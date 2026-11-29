# Stage 1: Identity, catalog and discovery — Soybeans

**Stage verdict: Fully functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Catalog identity/profile | catalog/data/crops/soybean.json; crops.ts#CROP_IDS | source-verified | loads distinct id/name/GDD/ceiling/price |
| Seed population/flags | catalog/seed-populations.ts#seedPopulationForCrop; crops.ts#loadCropCatalog | source-verified | population + flags resolve |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.

## Findings at this stage

- **SB-03 (Low, Current)** — seven provenance entries are estimate/fs25_reference with confidence low. Evidence: `catalog/data/crops/soybean.json:81-105` marks calendar/GDD/seeding/economics entries as estimate or fs25_reference with `confidence: low`.
  - Fix: Keep provenance surfaced in `get_crop_guide`; do not present estimate/low magnitudes as calibrated measurements.
  - Positive: `get_crop_guide` returns the provenance band alongside the number. Negative: A test treating 70 bu/ac or 1,150¢/bu as calibrated fails against the metadata.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
