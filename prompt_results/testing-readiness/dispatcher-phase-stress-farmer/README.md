# Dispatcher / phase-budget stress farmer — testing readiness

**Audit stance.** Tool-plumbing stress tester, seed convention `--seed 1`. **All results are source-verified** by direct reads of `lat.md` and `src/farmbench/**`; no seeded run or live model was executed, so nothing is labelled runtime-probed.

**Docs read (non-test):** `lat.md/simulation.md`, `tools.md`, `tool-domains.md`, `error-model.md`, `runner-internals.md`, `cli-and-operations.md`; root `README.md`.

## Verdict summary

| Plumbing area | Result | Evidence |
| --- | --- | --- |
| Phase budgets | HELD | `clock.ts:20-49`, `dispatcher.ts:924-937` |
| Night gates | HELD | `dispatcher.ts:1000-1014,1064-1084` |
| Idempotency | HELD | `dispatcher.ts:808-826,872-876` |
| Batches / rollback | HELD | `dispatcher.ts:1635-1697` |
| Sleep / advance clamps | HELD | `phase-controller.ts:26,53-70` |
| Result codes / telemetry | HELD | `registry-types.ts:383-400`, `dispatcher.ts:540` |
| Every phase commits | HELD (source) | `facade.ts:268`, `tick.ts:80-105` |

**Top finding:** `lockedUntilPhase` is cited under `engine/observe.ts#buildObservation` but exists only in dispatcher rejection envelopes (`dispatcher.ts:982,1195`). Per-area evidence in `01-phase-budgets.md` … `07-progress.md`; ranked fixes in `findings-and-fixes.md`.
