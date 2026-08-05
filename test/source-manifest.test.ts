import { describe, expect, it } from 'bun:test'
import { category } from '../src/source-manifest'

describe('source inventory classification', () => {
  it('separates tests, generated output, docs, configuration, and source', () => {
    expect(category('storage/framework/core/queue/tests/redis-contract.test.ts')).toBe('tests')
    expect(category('storage/framework/core/buddy/dist/commands/deploy.js')).toBe('generated')
    expect(category('docs/guide/buddy/commands.md')).toBe('documentation')
    expect(category('.github/workflows/ci.yml')).toBe('configuration')
    expect(category('storage/framework/core/actions/src/index.ts')).toBe('source')
    expect(category('public/favicon.ico')).toBe('assets-and-data')
  })

  // The suite is vendored in this repository now, so a reviewed Stacks tree has
  // no protocol material to bucket separately.
  it('no longer carries a vendored-protocol bucket', () => {
    expect(category('.github/protocol/suite/1.0-draft/catalog.json')).not.toBe('vendored-protocol')
  })
})
