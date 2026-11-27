# Verification — lat.md backlink coverage

Evidence ledger for this read-only audit. Timestamps are the audit date (2026-11-27); the working tree was not modified.

## Environment

| Item | Observed |
|---|---|
| `command -v bun` | MISSING |
| `command -v lat` | MISSING (but `node_modules/.bin/lat` exists and was invoked directly) |
| `node --version` | v26.13.1 |
| `typescript` (node_modules) | 6.0.3 |
| `git status --short` | clean before and after the audit |

## Runtime-probed commands

```
$ ./node_modules/.bin/lat check
All checks passed in 29.7s
Tip: Install ripgrep (rg) for faster code scanning.
(exit 0)

$ ./node_modules/.bin/tsc --noEmit
(exit 0, no output)

$ ./node_modules/.bin/biome check src tests scripts
(exit 0; 464 lines of warnings, e.g. lint/suspicious/noShadow
 at src/farmbench/engine/automation-assets.ts:155 and
 src/farmbench/engine/beneficials.ts:138)
```

The dedicated `lat_check` tool returned only `Check failed` with no diagnostics in this session; the repository-local CLI is treated as authoritative because it is the executable named by the project contract.

## Static scans (source-verified, not runtime probes)

- 616 `.ts` files under `src/farmbench/` parsed with `ts.createSourceFile`.
- 7,730 exported declarations; 1,106 with an `@lat:` in the contiguous preceding comment block; 740 total `@lat:` comments; all 616 files carry at least one.
- 185 `[[src/…]]` wiki links without a `#symbol` fragment across non-test `lat.md/*.md`.
- 99 prompt-cited anchor symbols checked for existence: 92 exist; 7 "absent" results were exploratory anonymous-handler name guesses not cited by any prompt and were discarded.
- Anchor-specific adjacency results are listed in `step-1-inventory.md`.

## Commands NOT run (blockers)

`bun run check`, `bun run lint`, `bun run types`, `bun run test`, `bun run function-size`, `bun run file-size`, `bun run reference:check`, `bun run farmbench --help`, `farmbench catalog check`, `farmbench smoke --seed 1`, `farmbench run --seed 1`. No live model provider was invoked; no seed-dependent behavior was reproduced. Any statement in this folder about those commands is a source-level reading of `package.json`, never a claimed runtime result.
