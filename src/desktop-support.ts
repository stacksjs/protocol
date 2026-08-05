import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { DesktopSupportRow } from './stacks'
import { desktopSupportMatrix, evidenceRoot } from './stacks'

const outputPath = resolve(evidenceRoot, 'desktop-support.json')

export function render(matrix: readonly DesktopSupportRow[]): string {
  const document = {
    schemaVersion: '1.0.0',
    generatedFrom: 'storage/framework/core/desktop/src/support.ts',
    stableTargets: matrix.filter(row => row.status === 'stable').length,
    externalGates: [
      'https://github.com/stacksjs/stacks/issues/2059',
      'https://github.com/stacksjs/stacks/issues/2062',
      'https://github.com/stacksjs/stacks/issues/2063',
    ],
    targets: matrix,
  }
  return `${JSON.stringify(document, null, 2)}\n`
}

/** A stable target must carry linked lifecycle evidence and enforced signing. */
export function unqualifiedStableTargets(matrix: readonly DesktopSupportRow[]): string[] {
  return matrix
    .filter(row => row.status === 'stable' && (!row.installLaunchEvidence || !row.updateRollbackEvidence || row.signing !== 'enforced'))
    .map(row => `${row.platform}/${row.architecture}`)
}

export async function run(): Promise<void> {
  const matrix = await desktopSupportMatrix()
  const expected = render(matrix)
  const stableTargets = matrix.filter(row => row.status === 'stable').length

  if (process.argv.includes('--write')) {
    mkdirSync(dirname(outputPath), { recursive: true })
    writeFileSync(outputPath, expected)
    console.log(`Wrote desktop support matrix (${stableTargets} stable targets)`)
  }
  else if (process.argv.includes('--check')) {
    if (!existsSync(outputPath) || readFileSync(outputPath, 'utf8') !== expected)
      throw new Error('desktop support evidence is stale; run bun run desktop')
    const unqualified = unqualifiedStableTargets(matrix)
    if (unqualified.length)
      throw new Error(`stable desktop target lacks required evidence: ${unqualified.join(', ')}`)
    console.log(`Desktop support matrix is current (${stableTargets} stable targets)`)
  }
  else {
    console.error('usage: bun src/desktop-support.ts --write | --check')
    process.exit(2)
  }
}

if (import.meta.main)
  await run()
