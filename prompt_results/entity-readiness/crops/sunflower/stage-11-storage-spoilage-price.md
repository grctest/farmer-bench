# Stage 11: Storage: ideal conditions, rot by condition, spoilage-to-price — Sunflowers

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Moisture band | crop-quality.ts#grainMoistureBandsForCrop:1759-1773 (grain only) | source-verified | oilseed ceiling defaults 15.5% |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Night passes shrink and regrade the lot; a badly held lot settles lower through the canonical price path.

## Findings at this stage

- **F-SUN-01 (Medium, Current)** — oilseed grade ceiling uses 15.5% grain default. Evidence: `crop-quality.ts#grainMoistureBandsForCrop:1759-1773` filters `handling_class === 'grain'` only and returns `gradeCeilingPct: Math.min(15.5, idealMax ?? 15.5)`. Sunflower is `oilseed` (28-32 lb/bu, ideal 8-10%, severe 15%) in `grain-handling.json`; `crop-completion-harvest.ts:1119` passes that ceiling to `harvestGrade`.
  - Fix: Include `oilseed` in `crop-quality.ts#grainMoistureBandsForCrop`'s profile filter so the published ceiling governs the grade.
  - Positive: An in-band 9% oilseed lot reaches its top grade. Negative: A damp 15% oilseed lot is high-moisture graded and docked.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
