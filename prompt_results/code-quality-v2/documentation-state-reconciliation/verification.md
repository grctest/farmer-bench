# Verification — documentation-state reconciliation

## Environment

`bun`: MISSING. `node`: v26.13.1. `typescript`: 6.0.3. `lat` CLI: `node_modules/.bin/lat`. `git status --short`: clean before and after.

## Runtime-probed

```
$ ./node_modules/.bin/lat check
All checks passed in 29.7s
(exit 0)

$ ./node_modules/.bin/tsc --noEmit
(exit 0, no output)

$ ./node_modules/.bin/biome check src tests scripts
(exit 0; 464 non-fatal warning lines)
```

## Static (source-verified, not runtime probes)

- 16 documentation claims inventoried and traced to `cli.ts`, `cli/commands/run.ts`, `cli/commands/smoke.ts`, `runner/play.ts`, `validity/gates.ts`, `validity/methodology.ts`, `engine/facade.ts`, `engine/tick.ts`, `package.json` and `scripts/check-reference-year.ts`.
- `scripts/check-function-length.ts` reimplemented with the TypeScript AST: 12 violations of the 800-line cap.
- `scripts/check-file-length.ts` reimplemented with the same `git ls-files` filter and baseline: 2 new oversized audit-output files, 2 source files grown 1 line beyond baseline.

## Explicitly not run

`bun run check`, `bun run farmbench --help`, `bun run farmbench catalog check`, `bun run farmbench smoke --seed 1`, `bun run farmbench run --seed 1`, `bun test`, `bun run reference:check`. No fixed-seed CLI output is claimed. The dedicated `lat_check` tool reported `Check failed` without diagnostics while the repository-local CLI passed; the CLI is treated as authoritative.

No repository file was modified, so there is no post-edit state to verify. All proposed documentation edits remain in `findings-and-fixes.md`.
