# Dispatcher / phase-budget stress farmer — testing readiness (re-run)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Current line numbers used.

**Docs read (non-test):** `lat.md/simulation.md`, `tools.md`, `tool-domains.md`, `error-model.md`, `runner-internals.md`, `cli-and-operations.md`; root `README.md`. `lat check` passes via node (`R`); no `bun` on PATH.

## Verdict summary

| Plumbing area | Result | Evidence |
| --- | --- | --- |
| Phase budgets | HELD (windows runtime-confirmed) | `clock.ts#PHASE_WINDOWS`, `dispatcher.ts:926-939` `S`,`R` |
| Night gates | HELD | `dispatcher.ts:1003-1014,1076-1087` `S` |
| Idempotency | HELD | `dispatcher.ts:811-830,875-879` `S` |
| Batches / rollback | HELD | `dispatcher.ts:1627-1741`, `session-snapshot.ts:151-159` `S` |
| Sleep / advance clamps | HELD (clamp runtime-confirmed) | `phase-controller.ts:26,53` `S`,`R` |
| Result codes / telemetry | HELD (mapping runtime-confirmed) | `registry-types.ts:383`, `dispatcher.ts:543` `S`,`R` |
| Every phase commits | HELD (source) | `facade.ts:268`, `tick.ts:80` `S` |

**Top finding:** `lockedUntilPhase` is cited under `engine/observe.ts#buildObservation` but exists only in dispatcher rejection envelopes (`dispatcher.ts:985,1198`). Per-area evidence in `01-…07-…`; ranked fixes in `findings-and-fixes.md`.
