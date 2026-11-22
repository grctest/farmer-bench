# Stage 4 — Morale and retention (bands, resignation risk, supply effects)

## Intended behavior

Morale bands and resignation risk should make retention a real labour-supply lever: fatigue, late pay and poor conditions raise quit risk, so protecting morale keeps the crew available through peaks. Intent is in `lat.md/machinery-labor.md#Hiring, morale, and comp` (`moraleBand`, `resignationRisk`, `trainWorker`) and `lat.md/environmental-systems.md#Worker safety` for the injury hook that can remove a hand.

## What works now

- `moraleBand` (engaged/steady/strained/quit-risk) and `resignationRisk(fatigue, payLate)` are implemented in `src/farmbench/engine/crew-morale.ts:3-15`, re-exported by `src/farmbench/engine/labour-management.ts:38-43`, and exposed through `workerPerformanceReport` / `get_worker_performance` (`src/farmbench/engine/worker-performance.ts:283-307`, `src/farmbench/tools/registry/labor-performance.ts:101-124`).
- The Night labour pass really moves morale and can really remove a hand: morale drifts toward a `jobSatisfaction` target each night (`src/farmbench/engine/labor-system.ts:650-666`); at `morale <= QUIT_MORALE_FLOOR` a seeded draw can set `employed = false`, stamp `resignedDay` and emit a `WORKER_QUIT` notice (`:719-744`). Wages accrued before quitting remain payable (`:759-760`). `set_worker_schedule` can grant time-off that recovers fatigue and lifts morale (`:622-634`), and `lat.md` notes a missing housing provision lowers the target (`:655-657`).

## What is broken or missing now

- **SH-4 (Medium, still-open; cross-cutting with large-crew CF-5 / crew-development CD-9): the reported risk is not the risk that drives quits.** The Night roll uses a fixed `QUIT_PROBABILITY = 0.05` at a fixed `QUIT_MORALE_FLOOR = 15` (`src/farmbench/engine/labor-system.ts:70-73,722-744`) and never calls `resignationRisk`. `jobSatisfaction` ignores payroll lateness (`src/farmbench/engine/labour-management.ts:54-69`), so late pay does not change morale or attrition even though `resignationRisk` reports a +0.25 bump for it. An agent watching `get_worker_performance` is told that paying late raises quit risk, but the simulation does not act on it. The cross-persona v3 audit records the same residual.
- Morale itself is real and mutable, so the "protect morale" half of the persona is functional; only the *risk signal to attrition* coupling is missing.

## Exact fixes

- SH-4: in the Night quit block (`src/farmbench/engine/labor-system.ts:722-744`), import `resignationRisk` from `./crew-morale.ts` and combine it with the payroll state, e.g. `const risk = resignationRisk(updated.fatigue, (state.labour?.payrollOverdueDays ?? 0) > 0); if (draw < Math.max(QUIT_PROBABILITY, risk))` (keep the morale floor as a precondition). Optionally fold lateness into `jobSatisfaction`'s target so the morale band moves too. Add a fixed-seed regression comparing quits under current-pay vs late-pay states.
