import { describe, expect, it } from 'bun:test'
import type { CapabilityDriver } from '../src/stacks'
import { render, validate } from '../src/driver-registry'
import { planDriverContracts } from '../src/run-driver-contracts'

const drivers: CapabilityDriver[] = [
  { category: 'cache', name: 'memory', status: 'supported', implementation: 'memory.ts', testEvidence: ['memory.test.ts'], topology: 'memory', prerequisites: [], limitations: [] },
  { category: 'cache', name: 'redis', status: 'partial', implementation: 'redis.ts', testEvidence: ['redis.test.ts'], topology: 'redis', prerequisites: ['Redis'], limitations: ['No live evidence'] },
  { category: 'queue', name: 'sqs', status: 'unsupported', implementation: null, testEvidence: [], topology: 'sqs', prerequisites: ['AWS'], limitations: ['Reserved'] },
]

describe('driver contract matrix planning', () => {
  it('runs only supported evidence and reports all other maturity states explicitly', () => {
    const plan = planDriverContracts(drivers)
    expect(plan.tests).toEqual(['memory.test.ts'])
    expect(plan.records.map(record => [record.name, record.execution])).toEqual([
      ['memory', 'run'],
      ['redis', 'not-run'],
      ['sqs', 'not-run'],
    ])
    expect(plan.records[1]?.reason).toContain('partial')
  })
})

describe('driver registry validation', () => {
  it('rejects a duplicate entry, an unknown category, and a supported driver with no evidence', () => {
    const errors = validate([
      { category: 'cache', name: 'memory', status: 'supported', implementation: null, testEvidence: [], topology: 'memory', prerequisites: [], limitations: [] },
      { category: 'cache', name: 'memory', status: 'supported', implementation: null, testEvidence: [], topology: 'memory', prerequisites: [], limitations: [] },
      { category: 'telepathy', name: 'thought', status: 'experimental', implementation: null, testEvidence: [], topology: 'none', prerequisites: [], limitations: ['unbuilt'] },
    ])
    expect(errors).toEqual(expect.arrayContaining([
      'cache/memory: duplicate registry entry',
      'cache/memory: supported driver has no test evidence',
      'telepathy/thought: unknown category',
    ]))
  })

  it('requires every category to register at least one driver', () => {
    expect(validate([])).toEqual(expect.arrayContaining([
      'database: no drivers registered',
      'queue: no drivers registered',
      'deploy: no drivers registered',
    ]))
  })
})

describe('driver registry rendering', () => {
  it('sorts by category then name and ends with a newline', () => {
    const document = JSON.parse(render(drivers)) as { drivers: Array<{ category: string, name: string }> }
    expect(document.drivers.map(driver => `${driver.category}/${driver.name}`)).toEqual(['cache/memory', 'cache/redis', 'queue/sqs'])
    expect(render(drivers).endsWith('}\n')).toBe(true)
  })
})
