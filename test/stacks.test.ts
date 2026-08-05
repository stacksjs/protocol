import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { argument, protocolRoot, resolveStacksRoot } from '../src/stacks'

describe('argument', () => {
  it('reads the value following a flag', () => {
    expect(argument('--stacks', ['bun', 'cli.ts', '--stacks', '/tmp/stacks'])).toBe('/tmp/stacks')
  })

  it('is undefined when the flag is absent', () => {
    expect(argument('--stacks', ['bun', 'cli.ts', '--check'])).toBeUndefined()
  })

  it('is undefined when the flag is last and carries no value', () => {
    expect(argument('--stacks', ['bun', 'cli.ts', '--stacks'])).toBeUndefined()
  })
})

describe('resolveStacksRoot', () => {
  const worktree = mkdtempSync(resolve(tmpdir(), 'protocol-stacks-'))
  mkdirSync(resolve(worktree, '.git'))

  it('prefers --stacks over everything else', () => {
    expect(resolveStacksRoot(['bun', 'cli.ts', '--stacks', worktree])).toBe(worktree)
  })

  it('rejects a path that does not exist', () => {
    expect(() => resolveStacksRoot(['bun', 'cli.ts', '--stacks', resolve(worktree, 'absent')]))
      .toThrow('No Stacks checkout at')
  })

  it('rejects a directory that is not a Git working tree', () => {
    const plain = mkdtempSync(resolve(tmpdir(), 'protocol-plain-'))
    expect(() => resolveStacksRoot(['bun', 'cli.ts', '--stacks', plain]))
      .toThrow('is not a Git working tree')
  })
})

describe('protocolRoot', () => {
  it('resolves to this repository, not the checkout under review', () => {
    expect(protocolRoot).toBe(resolve(import.meta.dir, '..'))
  })
})
