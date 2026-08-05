import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { CapabilityDriver } from './stacks'
import { capabilityRegistry, evidenceRoot, stacksPath } from './stacks'

const outputPath = resolve(evidenceRoot, 'drivers.json')

export function validate(registry: readonly CapabilityDriver[]): string[] {
  const errors: string[] = []
  const seen = new Set<string>()
  const categories = new Set(['database', 'queue', 'cache', 'storage', 'mail', 'realtime', 'deploy'])
  for (const driver of registry) {
    const id = `${driver.category}/${driver.name}`
    if (seen.has(id)) errors.push(`${id}: duplicate registry entry`)
    seen.add(id)
    if (!categories.has(driver.category)) errors.push(`${id}: unknown category`)
    if (driver.status === 'supported' && driver.testEvidence.length === 0) errors.push(`${id}: supported driver has no test evidence`)
    if (driver.status === 'supported' && /client-server|managed|smtp|redis/.test(driver.topology) && !driver.liveServiceContract)
      errors.push(`${id}: externally hosted driver cannot be supported without a retained live-service contract`)
    if (driver.liveServiceContract && !existsSync(stacksPath(driver.liveServiceContract.workflow)))
      errors.push(`${id}: live-service workflow does not exist: ${driver.liveServiceContract.workflow}`)
    if (driver.status !== 'supported' && driver.limitations.length === 0) errors.push(`${id}: non-supported driver must explain its evidence gap`)
    if (driver.status !== 'unsupported' && !driver.implementation) errors.push(`${id}: operational driver has no implementation`)
    if (driver.implementation && !existsSync(stacksPath(driver.implementation))) errors.push(`${id}: implementation path does not exist`)
    for (const testPath of driver.testEvidence) {
      if (!existsSync(stacksPath(testPath))) errors.push(`${id}: test evidence does not exist: ${testPath}`)
    }
  }
  for (const category of categories) {
    if (!registry.some(driver => driver.category === category)) errors.push(`${category}: no drivers registered`)
  }
  return errors
}

export function render(registry: readonly CapabilityDriver[]): string {
  const document = {
    schemaVersion: '1.0.0',
    generatedFrom: 'storage/framework/core/config/src/capabilities.ts',
    resultSemantics: {
      supported: 'Implemented, selected by configuration, and backed by checked-in automated evidence.',
      partial: 'Implemented, but missing live-service or feature-parity evidence.',
      experimental: 'Implemented for evaluation without a compatibility commitment or complete matrix.',
      unsupported: 'Reserved, planned, or intentionally unavailable; selection must fail loudly.',
    },
    drivers: [...registry].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)),
  }
  return `${JSON.stringify(document, null, 2)}\n`
}

export async function run(): Promise<void> {
  const registry = await capabilityRegistry()
  const errors = validate(registry)
  if (errors.length > 0) {
    for (const error of errors) console.error(`error: ${error}`)
    process.exit(1)
  }
  const expected = render(registry)
  if (process.argv.includes('--write')) {
    mkdirSync(dirname(outputPath), { recursive: true })
    writeFileSync(outputPath, expected)
    console.log(`Wrote ${registry.length} driver capability records`)
  }
  else if (process.argv.includes('--check')) {
    if (!existsSync(outputPath) || readFileSync(outputPath, 'utf8') !== expected)
      throw new Error('driver registry evidence is stale; run bun run drivers')
    console.log(`Driver registry is current (${registry.length} records)`)
  }
  else {
    console.error('usage: bun src/driver-registry.ts --write | --check')
    process.exit(2)
  }
}

if (import.meta.main)
  await run()
