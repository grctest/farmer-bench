# Stage 9: Harvest execution and quality grading — Oats

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Harvest grade | harvest.ts#harvestGrade:188 >=58; grainTestWeightBand:1782 | source-verified | 32 lb/bu cannot reach US No.1 (F-OAT-03) |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Harvest settlement checks header scope and combine settings, persists an integer lot with grade/dockage, and reconciles nutrient export.

## Findings at this stage

- **F-OAT-03 (Medium, Current)** — top oat lot at 32 lb/bu can only grade US No.2. Evidence: `harvest.ts#harvestGrade:172-189` hardcodes US No.1 at `testWeight >= 58`; `crop-quality.ts#grainTestWeightBand:1782-1827` derives 30-32 lb/bu for oats from the grain-handling profile; `crop-completion-harvest.ts:1116-1120` feeds that value in.
  - Fix: Give the low-test-weight band its own top-grade ladder or normalise the realised test weight to the crop band in `crop-quality.ts#grainTestWeightBand` / `harvest.ts#harvestGrade`.
  - Positive: A high-quality oat lot at 32 lb/bu reaches its top published grade. Negative: A genuinely light oat lot below the crop floor is still docked.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
