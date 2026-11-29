# Stage 6: Planting calendar: right, too early, too late — Oats

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Soil gate | timing-curves.ts:341-345 spring_grain 3 C; :395 mapping; :63 slope 4 C | source-verified | 3 C vs 4.4 C base (F-OAT-02) |
| Deadline | timing-curves.ts:908 final day 120; :982 void 0.7 | source-verified | live |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Planting settlement applies the timing slope, soil-temperature gate and final-planting coverage; replant rebinds seed, labour and a machine.

## Findings at this stage

- **F-OAT-02 (Medium, Current)** — spring_grain calibrated gate 3 C vs 4.4 C base / 4 C slope. Evidence: `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC=3` (`timing-curves.ts:341-345`); `calibratedPlantingCropForCrop('oats') -> spring_grain` (`:395`) and `calibratedPlantingSoilTempGate` (`:424-436`) are live callers (`crop-zones.ts:351`). `PLANTING_SLOPES.oats.minSoilTempC=4` (`:63`) and `oats.json#gdd.base_c=4.4` disagree.
  - Fix: Set `spring_grain.minSoilTempC` to the published 4 C floor or add per-crop calibrated groups.
  - Positive: A 4.5 C seedbed passes for oats. Negative: A 3.5 C seedbed is refused for oats.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
