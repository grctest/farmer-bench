# Stage 5 — Mass-balance reconciliation

Applied N minus uptake, export and losses versus the measured pool.

## What works

- `nutrientMassBalance` has two overloads: a full `NutrientFlux` form and a scalar applied/uptake/leached form (`src/farmbench/engine/soil.ts:1001-1065`).
- The assertion runs inside `updateSoilWithFlux` on every update: `assertNutrientMassBalance(soil, updatedSoil, nutrientFlux)` (`src/farmbench/engine/soil.ts:652`), so an unbalanced loss flux fails closed.
- `postNitrogenProcessFlux` accumulates mineralized/denitrified/leached plus an event count onto `soil.nitrogenProcessLedger` (`:646-650`, `:1067-1110`).

## What is broken or missing for an AI agent

- **The balance read does not show the settled ledger.** `get_nitrogen_balance` recomputes today's denitrification/leaching from the current pool instead of reading `soil.nitrogenProcessLedger` (`src/farmbench/tools/registry/observability.ts:2639-2668`). The ledger is persisted but referenced nowhere in `observe-views.ts`, so the agent can never see cumulative mineralized/denitrified/leached for reconciliation. (Medium, F-4.)
- **The read's anaerobic gate disagrees with the simulation.** The tool hardcodes `anaerobicGateOpen: wfps > 0.6` (`:2669`), while the live denitrification onset is `DENITRIFICATION_ONSET_WFPS = 0.5` (`src/farmbench/engine/soil.ts:453`). Between 0.5 and 0.6 WFPS denitrification is running but the read says the gate is closed. (High, F-2.)
- The read uses drainage capacity rather than actual drainage (stage 4), so its leaching estimate is not the settled leaching.

## What is live

Mass balance is enforced in settlement; the gap is in the read presented back to the agent.
