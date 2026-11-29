# Stage 6: Planting calendar: right, too early, too late — Canola/rapeseed (spring type)

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Optimum | timing-curves.ts:77-84 optimalDay 67 | source-verified | ~7% penalty inside Apr 1-15 optimum |
| Deadline | timing-curves.ts:912 final day 140 | source-verified | live |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Planting settlement applies the timing slope, soil-temperature gate and final-planting coverage; replant rebinds seed, labour and a machine.

## Findings at this stage

- **F-CAN-01 (High, Current)** — optimalDay 67 (Mar 8) vs catalog Apr 1-15 midpoint. Evidence: `timing-curves.ts#PLANTING_SLOPES.canola.optimalDay=67` (`:77-84`) with a self-contradicting comment claiming 'midpoint DOY 67 (Apr 8)' while DOY 67 is Mar 8; `canola.json` optimal window is Apr 1-15 (DOY 91-105, midpoint 98). Canola has no calibrated group (`calibratedPlantingCropForCrop`, `:390-401`), so `plantingDateYieldFactor` applies a ~7% loss inside the published optimum.
  - Fix: Set `PLANTING_SLOPES.canola.optimalDay` to the Apr 1-15 midpoint (DOY 98) and correct the comment.
  - Positive: An Apr 8 planting receives no timing penalty. Negative: A Mar 8 planting is penalised as early.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
