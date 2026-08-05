import { describe, expect, it } from 'bun:test'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { commands } from '../src/cli'
import { protocolRoot } from '../src/stacks'

describe('cli command table', () => {
  it('resolves every command to a module that exists', () => {
    for (const [name, command] of Object.entries(commands))
      expect(existsSync(resolve(protocolRoot, 'src', `${command.module.slice(2)}.ts`))).toBe(true)
  })

  it('pairs every generator with a check', () => {
    const generators = Object.entries(commands).filter(([name, command]) => command.mode === '--write' && name !== 'sync')
    for (const [name] of generators)
      expect(commands[`${name}:check`]?.mode).toBe('--check')
    expect(commands.check?.mode).toBe('--check')
  })

  // package.json scripts are the CI surface; a command with no script is a
  // command CI cannot run.
  it('exposes every command as a package script', async () => {
    const pkg = await Bun.file(resolve(protocolRoot, 'package.json')).json() as { scripts: Record<string, string> }
    for (const name of Object.keys(commands)) {
      if (name === 'desktop:attest') continue // driven directly by the lifecycle workflow
      expect(pkg.scripts[name]).toBe(`bun src/cli.ts ${name}`)
    }
  })
})
