# Stacks protocol

The vendored protocol suite, the Stacks conformance adapter, and the release
evidence tooling. This repository owns the governance material that used to live
under `.github/protocol/` and `storage/framework/core/buddy/src/commands/protocol/`
in [`stacksjs/stacks`](https://github.com/stacksjs/stacks).

Every command here inspects a Stacks checkout rather than the repository it ships
in, so the implementation under review and the tooling that reviews it version
independently.

## Setup

```bash
bun install
```

## Pointing at a Stacks checkout

Resolution order, first match wins:

1. `--stacks <path>` on any command
2. the `STACKS_ROOT` environment variable
3. `../stacks`, relative to this repository

The path must be a Git working tree; the manifest commands read immutable Git
objects out of it, so a shallow clone will not resolve a pinned revision.

## Commands

```bash
bun run check            # the vendored suite matches its lock, catalog + fixtures are sound
bun run sync             # re-vendor the suite from a local stacksjs/rfcs checkout
bun run conformance      # execute the adapter against Stacks and write a report
bun run manifest         # pin an immutable Stacks source revision
bun run release          # map a Stacks release tag to its packages
bun run drivers          # generate the driver capability evidence
bun run drivers:test     # run the supported-driver contract matrix
bun run desktop          # generate the desktop support matrix evidence
bun run pantry           # generate the Pantry toolchain evidence
bun run craft            # generate the Craft packaging evidence
```

Each generator has a `:check` counterpart that regenerates in memory and fails if
the committed artifact is stale or hand-edited. Those are what CI runs.
