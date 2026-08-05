import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { protocolRoot } from '../src/stacks'

const workflowDirectory = resolve(protocolRoot, '.github/workflows')
const workflow = readFileSync(resolve(workflowDirectory, 'desktop-lifecycle.yml'), 'utf8')
const repositoryWorkflows = readdirSync(workflowDirectory)
  .filter(path => path.endsWith('.yml') || path.endsWith('.yaml'))
  .map(path => readFileSync(resolve(workflowDirectory, path), 'utf8'))
  .join('\n')

describe('desktop lifecycle workflow', () => {
  it('packages Craft before allocating the Stacks dependency graph', () => {
    const craftInstall = workflow.indexOf('- name: Install Craft dependencies')
    const lifecycle = workflow.indexOf('- name: Exercise native package lifecycle')
    const reclaim = workflow.indexOf('- name: Reclaim Craft dependency space')
    const stacksInstall = workflow.indexOf('- name: Install Stacks dependencies')
    const stacksTests = workflow.indexOf('- name: Verify Stacks update security contracts')

    expect([craftInstall, lifecycle, reclaim, stacksInstall, stacksTests].every(index => index >= 0)).toBe(true)
    expect(craftInstall).toBeLessThan(lifecycle)
    expect(lifecycle).toBeLessThan(reclaim)
    expect(reclaim).toBeLessThan(stacksInstall)
    expect(stacksInstall).toBeLessThan(stacksTests)
    expect(workflow).toContain('working-directory: .craft-contract\n        run: bun scripts/native-lifecycle.ts --install')
    expect(workflow).toContain('rm -rf .craft-contract/node_modules')
  })

  it('provisions explicit macOS descriptor capacity for Bun installs', () => {
    expect(workflow.match(/ulimit -n 65536/g)).toHaveLength(2)
    expect(workflow).toContain('if [ "$RUNNER_OS" = "macOS" ]')
  })

  it('uses a compatible preinstalled WiX 3.14 before installing it', () => {
    const discovery = workflow.indexOf('$bin = Get-ChildItem')
    const install = workflow.indexOf('choco install wixtoolset')

    expect(discovery).toBeGreaterThan(0)
    expect(discovery).toBeLessThan(install)
    expect(workflow).toContain("$version.StartsWith('3.14')")
    expect(workflow).toContain('--allow-downgrade')
  })

  // The attestation records the revision it reviewed, and in this repository
  // GITHUB_SHA is the protocol commit rather than the Stacks one — so the
  // workflow has to resolve and export it from the checkout itself.
  it('attributes the attestation to the reviewed Stacks revision', () => {
    const record = workflow.indexOf('STACKS_REVISION=$(git -C .stacks rev-parse HEAD)')
    const attest = workflow.indexOf('bun src/desktop-lifecycle-report.ts')
    expect(record).toBeGreaterThan(0)
    expect(record).toBeLessThan(attest)
  })

  it('retains artifacts through maintained Node 24 action runtimes', () => {
    expect(repositoryWorkflows).not.toMatch(/actions\/upload-artifact@v[1-6]\b/)
    expect(repositoryWorkflows).not.toMatch(/actions\/download-artifact@v[1-7]\b/)
    expect(repositoryWorkflows).toMatch(/actions\/upload-artifact@v7\b/)
  })
})
