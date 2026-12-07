# Stage 3 — Tick driver

Trace `runTick`; does it actually execute systems in that canonical order on every phase?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `runTick` |
| Registration/availability | exported `tick.ts:87`; live caller `facade.ts:344` (`endPhase`) |
| Handler | `runTick` loop `tick.ts:102-108` |
| Engine mutation | advances clock, folds system results |
| Scheduler/Night caller | every phase through `endPhase` |
| Persisted state/invariants | `assertStateInvariants` (`tick.ts:116-118`) |
| Observation/alert | none |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/tick.ts:87-120` |
| Evidence class | source-verified |

## Trace

`runTick` advances the clock once (`tick.ts:102-105`), then folds `systems` in the order supplied (`:106-108`). `validateSystemOrder` rejects any system whose canonical index is not strictly increasing, plus unknown/duplicate names (`:144-163`), so the executed order must be a subsequence of `CANONICAL_SYSTEM_ORDER`. `facade.ts:344` is the live caller. The driver faithfully executes the canonical order on every phase; the defect is the order itself (stage 2), not the driver.
