# Testing prompt: The forged-raster and tool-ref farmer

Audit report for `prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`.
Re-derived from current source and fixed-seed runtime probes on 2026-12-29.

## Verdict

**Partially supported — authority paths hold, one advisory-kernel claim is false, and two reference-validation gaps exist.**

- Forged `get_grid_status` output cannot change settlement or graded yield: the handler is read-only, the tool boundary rejects unknown summary keys, and settlement reads `state.gridQuality` (engine truth), not the observation summary. (`runtime-probed`, seed 1)
- `sprayDepositCell` is **not** advisory-only: `applyGridTickToState` calls it on the live path and a zoned spray commit (via `queueZoneCommitDelta`) produces non-zero tissue damage. `lat.md/spatial-internals.md#Cell kernels` is stale. (`runtime-probed`, `existing-test`)
- `validateRegisteredToolReference` catches `UNKNOWN_TOOL` and `EMPTY_REFERENCE` once the registry installs its 533 provider-visible names, and repeated calls are idempotent. However, the lenient variant accepts any (including empty) reference before install, an embedded `action:` suffix is never validated, and `get_observation` publishes a state-supplied `notice.enablingTool` verbatim without registry validation. (`runtime-probed`)
- The spatial plumbing leaks across sessions: live zone-commit deltas are queued unscoped (process-global) and `get_grid_status` reads the process-global `lastGridTickStats()` instead of the session world. (`runtime-probed`)

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| 1. Summary is advisory | Pass (read-only; unknown keys rejected) | runtime-probed |
| 2. Engine truth wins | Pass (harvest/NAV read `state.gridQuality`) | source-verified + runtime-probed |
| 3. Advisory kernel `sprayDepositCell` | **Fail** — live grid tick calls it; tissue damage produced | runtime-probed + existing-test |
| 4. Unknown reference caught after install | Pass for `validateRegisteredToolReference`; fail for observation-published state `enablingTool` | runtime-probed |
| 5. No duplicate validation / reload | Partial — idempotent, repeats up to 3× per notice; uninstalled module passes all | runtime-probed |

## Report contents

- [verification.md](verification.md) — environment, commands, probes, observed codes and state/NAV effects
- [findings-and-fixes.md](findings-and-fixes.md) — findings ranked by severity with file/symbol fixes
- [01-summary-advisory.md](01-summary-advisory.md)
- [02-engine-truth-wins.md](02-engine-truth-wins.md)
- [03-advisory-kernel.md](03-advisory-kernel.md)
- [04-unknown-reference.md](04-unknown-reference.md)
- [05-no-duplicate-validation.md](05-no-duplicate-validation.md)

## Method

- Fixed seed `1` (`createRun({ seed: '1' })`), session created with `createSession` from `src/farmbench/runner/dispatcher.ts`; no live model provider was called.
- Evidence classes used in this report: `runtime-probed` (a fixed-seed command was executed and its output recorded), `existing-test` (a checked-in test was executed), `source-verified` (read from current source).
- Runtime probes live under `/tmp/fb40/` (outside the report folder) so `prior/` and `probes/` remain untouched.
- Every line reference was resolved against the tree at audit time.
