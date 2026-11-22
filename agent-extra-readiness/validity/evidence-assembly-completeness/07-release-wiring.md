# Stage 7 — Release wiring

## Suspected seam

Prompt §4: "no release path is proven to require a complete bundle before publishing." Confirmed.

## `scripts/release.ts#runReleaseWorkflow`

`RELEASE_COMMANDS` (release.ts:28-41) is the complete release sequence:
```
release-metadata -> bun scripts/release-check.ts
security         -> bun scripts/check-security.ts
types            -> bun run types
lint             -> bun run lint
architecture     -> bun run arch
catalog          -> bun run catalog
golden           -> bun test tests/golden
cli-help         -> bun run farmbench -- --help
smoke            -> bun run farmbench smoke --seed 1
```
`runReleaseWorkflow` (release.ts:44-82) iterates exactly this list and computes `ok` from those nine exit codes. **No step runs `validity:gates`, `--collect`, or any completeness helper.** `release.ts` imports only `version.ts` (release.ts:4-8) — it cannot call `validityEvidenceComplete` even in principle.

`scripts/release-check.ts#runReleaseCheck` is the `release-metadata` step. Its `REQUIRED_SCRIPTS` array includes `'validity:gates'` (release-check.ts:20-31), but the check only asserts `typeof scripts[script] === 'string'` (release-check.ts:70-72) — it verifies the *script string exists in package.json*, never executes it or evaluates evidence. This is the strongest form of the advisory-only seam: release metadata "knows" the gate exists and still does not run it.

`package.json` `check` script (the aggregate dev gate) also omits `validity:gates` even though it runs `lint`, `types`, `arch`, `catalog`, `security`, `methodology:check`, `release-check`, and `reference:check`.

## Live-caller chains

- `runReleaseWorkflow` — defined release.ts:44 → called by `if (import.meta.main)` at release.ts:133-134 (i.e. `bun run release`), and by `tests/unit/scripts/security-release.test.ts:53`. No other caller.
- `validityEvidenceComplete` / `missingEvidenceSections` — only definitions and public barrel re-exports (see [04](04-completeness-check.md), [05](05-missing-section-report.md)). There is no edge from either into `release.ts`, `release-check.ts`, or `cli.ts`.
- Dispatcher/publish surface: `src/farmbench/cli.ts` contains no `publish`/`release`/`validity` command; no tool in the dispatcher registry is a publish action.

## Probe result

Instrumented probe calling `runReleaseWorkflow({ execute: ... returns 0, write: () => {} })` (P5):
```
release ok=true steps=9
  bun scripts/release-check.ts
  bun scripts/check-security.ts
  bun run types
  bun run lint
  bun run arch
  bun run catalog
  bun test tests/golden
  bun run farmbench -- --help
  bun run farmbench smoke --seed 1
mentions validity=false
any completeness helper imported=false
```
A release can therefore be `ok=true` while the evidence bundle is the incomplete P1 bundle, and while the public helper would answer `validityEvidenceComplete(...) === false` if anyone asked.

## Verdict

**Broken.** Completeness is neither a release command nor a release predicate; it is not even part of the aggregate `check`.

## Fix

See **F1** in [findings-and-fixes.md](findings-and-fixes.md).
