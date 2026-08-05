import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/** This repository's root: the suite, the lock, and the evidence live below it. */
export const protocolRoot: string = resolve(import.meta.dir, '..')

export const suiteRoot: string = resolve(protocolRoot, 'suite/1.0-draft')
export const lockPath: string = resolve(protocolRoot, 'suite.lock.json')
export const evidenceRoot: string = resolve(protocolRoot, 'evidence')

/**
 * Where generated, uncommitted reports land. A relative `PROTOCOL_REPORT_DIR`
 * resolves against this repository, not the working directory — the conformance
 * adapter chdirs into the Stacks checkout to run.
 */
export function reportRoot(): string {
  return resolve(protocolRoot, process.env.PROTOCOL_REPORT_DIR || 'reports')
}

/** The value following `name` in argv, or undefined when absent. */
export function argument(name: string, argv: string[] = process.argv): string | undefined {
  const index = argv.indexOf(name)
  return index === -1 ? undefined : argv[index + 1]
}

/**
 * The Stacks checkout under review. Resolution is `--stacks`, then
 * `STACKS_ROOT`, then a sibling `../stacks` — the tooling reviews an
 * implementation it does not ship with, so the path has to be explicit
 * somewhere and a sibling checkout is the common case.
 */
export function resolveStacksRoot(argv: string[] = process.argv): string {
  const candidate = argument('--stacks', argv) || process.env.STACKS_ROOT || resolve(protocolRoot, '../stacks')
  const root = resolve(candidate)
  if (!existsSync(root))
    throw new Error(`No Stacks checkout at ${root}; pass --stacks <path> or set STACKS_ROOT`)
  if (!existsSync(resolve(root, '.git')))
    throw new Error(`${root} is not a Git working tree; the manifest commands read immutable Git objects`)
  return root
}

let cachedRoot: string | undefined

/** `resolveStacksRoot`, resolved once per process. */
export function stacksRoot(): string {
  cachedRoot ??= resolveStacksRoot()
  return cachedRoot
}

/** A path inside the Stacks checkout. */
export function stacksPath(path: string): string {
  return resolve(stacksRoot(), path)
}

/**
 * Import a module out of the Stacks checkout by repository-relative path.
 *
 * Bun resolves the module's own `@stacksjs/*` imports against the checkout it
 * lives in, so the framework's internal graph loads from Stacks' node_modules
 * rather than this repository's.
 */
export async function importFromStacks<T>(path: string): Promise<T> {
  return await import(stacksPath(path)) as T
}

/**
 * A driver in the Stacks runtime capability registry. Structurally mirrors
 * `storage/framework/core/config/src/capabilities.ts`; declared here so this
 * repository typechecks without a Stacks checkout present.
 */
export interface CapabilityDriver {
  category: string
  name: string
  status: 'supported' | 'partial' | 'experimental' | 'unsupported'
  implementation: string | null
  testEvidence: string[]
  topology: string
  prerequisites: string[]
  limitations: string[]
  liveServiceContract?: { service: string, version: string, workflow: string }
}

/** Mirrors `storage/framework/core/desktop/src/support.ts`. */
export interface DesktopSupportRow {
  platform: 'darwin' | 'linux' | 'win32'
  architecture: 'arm64' | 'x64'
  status: 'stable' | 'experimental' | 'unsupported'
  osVersions: string[]
  packageFormat: string
  signing: 'enforced' | 'pending'
  notarization: 'enforced' | 'pending' | 'not-applicable'
  installLaunchEvidence: string | null
  updateRollbackEvidence: string | null
  packagingEvidence: string
  blockingIssues: string[]
  limitations: string[]
}

export async function capabilityRegistry(): Promise<readonly CapabilityDriver[]> {
  const module = await importFromStacks<{ capabilityRegistry: readonly CapabilityDriver[] }>('storage/framework/core/config/src/capabilities.ts')
  return module.capabilityRegistry
}

export async function desktopSupportMatrix(): Promise<readonly DesktopSupportRow[]> {
  const module = await importFromStacks<{ desktopSupportMatrix: readonly DesktopSupportRow[] }>('storage/framework/core/desktop/src/support.ts')
  return module.desktopSupportMatrix
}
