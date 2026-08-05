/**
 * One entrypoint for every protocol command, so a caller never has to know
 * which module implements which check. Each module still parses its own argv
 * flags, so `--stacks`, `--source`, `--revision`, and `--tag` pass straight
 * through; this only injects the `--write` / `--check` mode the underlying
 * tools expect.
 */

interface Command {
  summary: string
  module: string
  mode?: '--write' | '--check'
}

export const commands: Record<string, Command> = {
  'sync': { summary: 'Re-vendor the protocol suite from a local stacksjs/rfcs checkout', module: './sync-suite', mode: '--write' },
  'check': { summary: 'Verify the vendored suite is pinned and internally consistent', module: './sync-suite', mode: '--check' },
  'conformance': { summary: 'Execute the adapter against Stacks and write a report', module: './run-conformance' },
  'manifest': { summary: 'Pin an immutable Stacks source revision', module: './source-manifest', mode: '--write' },
  'manifest:check': { summary: 'Verify the source manifest is current', module: './source-manifest', mode: '--check' },
  'release': { summary: 'Map a Stacks release tag to its packages', module: './release-manifest', mode: '--write' },
  'release:check': { summary: 'Verify the release manifest is current', module: './release-manifest', mode: '--check' },
  'drivers': { summary: 'Generate the driver capability registry evidence', module: './driver-registry', mode: '--write' },
  'drivers:check': { summary: 'Verify the driver capability registry evidence', module: './driver-registry', mode: '--check' },
  'drivers:test': { summary: 'Run the supported-driver contract matrix', module: './run-driver-contracts' },
  'desktop': { summary: 'Generate the desktop support matrix evidence', module: './desktop-support', mode: '--write' },
  'desktop:check': { summary: 'Verify the desktop support matrix evidence', module: './desktop-support', mode: '--check' },
  'desktop:attest': { summary: 'Validate and attest a Craft native lifecycle report', module: './desktop-lifecycle-report' },
  'pantry': { summary: 'Generate the Pantry toolchain evidence', module: './pantry-evidence', mode: '--write' },
  'pantry:check': { summary: 'Verify the Pantry toolchain evidence', module: './pantry-evidence', mode: '--check' },
  'craft': { summary: 'Generate the Craft packaging evidence', module: './craft-evidence', mode: '--write' },
  'craft:check': { summary: 'Verify the Craft packaging evidence', module: './craft-evidence', mode: '--check' },
}

function usage(): string {
  const width = Math.max(...Object.keys(commands).map(name => name.length))
  const rows = Object.entries(commands).map(([name, command]) => `  ${name.padEnd(width)}  ${command.summary}`)
  return `usage: bun src/cli.ts <command> [--stacks <path>]\n\n${rows.join('\n')}\n`
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<void> {
  const name = argv[0]
  if (!name || name === '--help' || name === '-h') {
    console.log(usage())
    process.exit(name ? 0 : 2)
  }

  const command = commands[name]
  if (!command) {
    console.error(`unknown command: ${name}\n`)
    console.error(usage())
    process.exit(2)
  }

  // The tools read process.argv directly, so hand them the mode they expect
  // and drop the command name they do not recognise.
  process.argv = [process.argv[0] ?? 'bun', process.argv[1] ?? 'cli.ts', ...argv.slice(1), ...(command.mode ? [command.mode] : [])]
  const module = await import(command.module) as { run: () => void | Promise<void> }
  await module.run()
}

if (import.meta.main)
  await main()
