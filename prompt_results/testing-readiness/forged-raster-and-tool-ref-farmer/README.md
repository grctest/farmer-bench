# Testing prompt: The forged-raster and tool-ref farmer

Audit report for `prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`.
Re-derived from current source and fixed-seed runtime probes on 2026-12-29.

## Post-implementation verdict (2026-12-30)

**All findings are enforced and verified.** The advisory-kernel documentation
now matches the live grid tick, zone-commit deltas are world/seed-scoped,
`get_grid_status` LOD telemetry reads the session world, state-supplied notice
`enablingTool` values are validated before publication, `finalizeAlert`
validates once and drops invalid references, embedded `action:` suffixes are
checked against each tool's published action vocabulary (`UNKNOWN_ACTION`),
blank references are rejected before install, and the installed tool registry
survives module reloads. See the "Implementation status" table appended to
[findings-and-fixes.md](findings-and-fixes.md) for per-finding files and
verification evidence.

The authority paths that protect settlement remain intact: forged
`get_grid_status` output cannot change settlement or graded yield, and
settlement reads `state.gridQuality` (engine truth). (`runtime-probed`, seed 1)

## Verdict (original audit)

**Partially supported — authority paths hold, one advisory-kernel claim is false, and two reference-validation gaps exist.**

(Original audit finding; all items are now resolved — see the
post-implementation verdict above and the "Implementation status" table in
[findings-and-fixes.md](findings-and-fixes.md).)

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

## Implementation status (2026-12-30)

All eight findings are implemented and verified; every finding is enforced in
the current tree.

- **F-40-1** — `lat.md/spatial-internals.md#Cell kernels` now documents the
  live `sprayDepositCell` call; reserved advances remain opt-in.
- **F-40-2** — zone-commit raster deltas are scoped by `GridWorld`/seed and
  the scheduler threads the session scope through `applyZoneDECommit`; a
  scoped delta never reaches another world.
- **F-40-3** — `noticeEnablingTool` validates state-supplied `enablingTool`;
  `get_observation` no longer publishes an unknown reference.
- **F-40-4** — `liveGridSummary` calls `lastGridTickStats(world)`, so LOD
  telemetry comes from the session's own world.
- **F-40-5** — `lat.md/tool-plumbing.md#get_grid_status entry` now documents
  schema-boundary `VALIDATION_ERROR` for `limit > 25` and the handler
  `BATCH_TOO_LARGE` as a defensive guard.
- **F-40-6** — `finalizeAlert` validates once and the alert surface callers no
  longer double-validate.
- **F-40-7** — embedded `action:` hints are validated against the tool's
  published action vocabulary (`UNKNOWN_ACTION` for bogus actions).
- **F-40-8** — blank references are rejected before install, the installed
  registry survives module reload via `globalThis`, and session boot asserts
  the registry is installed.
- The `get_apiary_status` source-literal alias test gap is fixed; the
  enabling-tool-integrity suite passes 16/16.
