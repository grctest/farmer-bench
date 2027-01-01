# Verification — season-orchestration-attempt-farmer

All probes below were run from `/workspace/farmer-bench` on 2026-12-31 with a
`ScriptedProvider` (no live model provider). Only surgically targeted tests were run.

## Targeted tests

### `bun test tests/unit/season/season-resume.test.ts` — exit 0
```
7 pass, 0 fail, 24 expect() calls
(pass) season resume > reuses completed attempts from the progress journal
(pass) season resume > a foreign, unsealed or cross-season journal manifest cannot resume
(pass) season resume > a harness-failure manifest without model settings still pins session span
(pass) season resume > resume without a data directory is rejected rather than starting fresh
(pass) season resume > resuming with a reordered committed seed set fails closed
(pass) season resume > conflicting duplicate terminal progress records fail closed
(pass) season resume > a terminal progress write failure fails the season instead of resuming blind
```

### `bun test tests/unit/season/concurrency.test.ts` — exit 0
```
4 pass, 0 fail, 41 expect() calls
(pass) season robustness > a harness exception is recorded once and never rejects the season
(pass) season robustness > an adapter construction failure aborts at preflight before any attempt
(pass) season robustness > telemetry request IDs are unique across concurrent attempts
(pass) season robustness > scores are identical at pool size 1 and 2; oversize settings are capped
```

### `bun test tests/unit/tools/season-manifest.test.ts tests/unit/season/manifest-seal.test.ts` — exit 0
```
5 pass, 0 fail, 17 expect() calls
(pass) season manifest tool > reads a committed manifest and reports NOT_FOUND for an unknown season
(pass) season manifest seal > content hashes bind the scored core and detect tampering
(pass) season manifest seal > excludes wall-clock latency and environment evidence from the hash
(pass) season manifest seal > bundles seal when every attempt carries a hash, else omit
(pass) season manifest seal > publication requires an archive content seal and rejects a replaced archive
```

### `bun test tests/unit/tools/season-manifest.test.ts` (after adding the tamper regression) — exit 0
```
1 pass, 0 fail, 5 expect() calls
```
The added case writes a hand-edited attempt with a stale `contentHash` and asserts
`get_season_manifest` returns `VALIDATION_ERROR`.

Regression review cross-check: `readSeasonManifestSync` now maps a missing archive file to
`TypeError` (→ `VALIDATION_ERROR`) instead of surfacing `ENOENT` (→ `NOT_FOUND`); covered by
`tests/unit/tools/season-manifest-tool.test.ts` and `tests/unit/tools/season-manifest.test.ts`
(3 pass).

## Lint/format

### `bunx biome check tests/unit/season/season-resume.test.ts tests/unit/season/concurrency.test.ts tests/unit/tools/season-manifest.test.ts src/farmbench/season/orchestration.ts src/farmbench/season/manifests.ts src/farmbench/season/progress.ts` — exit 0
```
Checked 6 files in ... No fixes applied.
```

## Type check (environment-limited)

### `bun run types` — exit 134 (Node heap OOM at the default ~4 GB)
```
FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory
```
Retries:
- `NODE_OPTIONS=--max-old-space-size=10240 bun run types` — manually terminated after
  >20 minutes without completing.
- Narrow file-set `tsc --ignoreConfig --noEmit ... <6 changed files>` with
  `NODE_OPTIONS=--max-old-space-size=8192` — exit 134 (heap reached 8 GB after ~15 min).

The repository tsconfig type-checks the full `src/**`, `tests/**`, `scripts/**` graph and
cannot complete inside the sandbox memory budget. No type error was emitted before the
process aborted; runtime (bun) execution of all touched files and their tests passes.

## Not run (per instructions)
- No full test suite, no golden/reference regeneration, no broad generators, no live provider.

## Code-inspection verification for already-fixed findings
- F2: `src/farmbench/tools/registry/foundation.ts` imports `readSeasonManifestSync` and the
  `get_season_manifest` handler calls it (returns `NOT_FOUND` on ENOENT, `VALIDATION_ERROR`
  on integrity failure).
- F3: `src/farmbench/season/cli.ts#runSeasonCli` sets
  `archiveContentReader: (archivePath) => readFile(archivePath)`, so `orchestrateSeason`
  computes and persists `archiveContentSeal`.
