# Stage 3 — Nitrogen to protein

The pivotal question for this lens: does a computed protein number actually land on the harvested lot that gets sold? **Yes, for barley that receives a nitrogen fertilize work order.** `barleyProteinPctFromNitrogen` is called when N is applied to a barley stand, and its result is written to `field.proteinInputs.proteinPct`; at harvest that value (or a recomputation from rate/timing/soil N) feeds the malting grade and is copied into `harvestReport.proteinPct` on the lot. The seam is real, not advisory — the only weakness is reachability when no N is applied or when the work order never binds.

## What works

- `applyFertilizerWorkOrder` records `proteinInputs` on the field when `isNitrogen && field.cropStand?.cropId === 'barley'`, including `nitrogenRateLbAc`, `nitrogenTiming` (the `pre_plant|side_dress|top_dress` growth stage at application), `soilNSupplyLbAc` and a precomputed `proteinPct` (`src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder:263-280`, spread onto the field at `:281-294`). [[lat.md/crops#Crops and soil#Nutrients and fertilizer]]
- `barleyProteinPctFromNitrogen` is defined at `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen:105-123`: `9.5 + (supply + rate·timingUplift − 60)·0.022`, clamped 7–16%, with top-dress ×1.6 and side-dress ×1.2. Its production callers are `crop-operations.ts:272`, `crop-completion.ts:917` and the guidance tool `observability.ts:1155`; tests at `tests/unit/engine/nutrient-credits-quality.test.ts:268-299`. **The prompt's section-4 file citation is wrong** — the function lives in `crop-nutrients.ts`, not `crop-completion.ts`.
- At harvest, `crop-completion.ts:913-940` reads `field.proteinInputs.proteinPct` (or recomputes it from rate/timing/soil N at `:917-925`) and passes it to `maltingBarleyQuality` at `:927`. [[lat.md/crops#Crop quality and rotation memory]]
- The resolved protein is persisted on the saleable lot: `maltingProteinPct` is written to `harvestReport.proteinPct` at `crop-completion.ts:1118-1120`, and `harvestToInventory` carries `harvestReport` onto the `InventoryLotState` (`harvest.ts:333-378`; `state/storage-state.ts:45`). [[lat.md/events-markets#Markets and prices]]
- The timing values are type-consistent: `ProteinInputState.nitrogenTiming` is `GrowthStageAtApplication = pre_plant|side_dress|top_dress` (`state/foundation-seams.ts:27-34,208-213`), matching the helper signature, and the invariant at `state/invariants-foundation.ts:109-117` validates it against the same set.

## What is broken or missing for an AI agent

- **Reachability depends on a real N application.** If no nitrogen work order is applied to a barley stand, `field.proteinInputs` stays undefined and the harvest branch sets `maltingFactor = 0.7`, `maltingGrade = 'feed'` with no protein on the report (`crop-completion.ts:935-939`). The persona must actually bind and complete a fertilize order; a `proposed` order that never runs leaves no protein signal.
- **The protein number is never observable** on the resulting lot through any tool (only `get_malting_n_guidance` shows the *projected* curve; see stage 1). The agent cannot confirm at harvest which protein its N program produced — it only sees the resulting `malting`/`feed` grade in `get_nav`.
- Fertilize work-order binding/activation is a separate risk outside this lens: a queued or unbound order cannot mutate the field, so no `proteinInputs` is recorded. The work-order path is audited generically in [[lat.md/tool-domains#Work-order tools]].

## How to fix

- Echo `field.proteinInputs.proteinPct` in `get_field_status`/`buildObservation` so the agent sees the nitrogen-derived protein before harvest, and add `proteinPct` to `lotNavLines` (`zone-observability.ts:265-280`) so it sees the realized value after harvest.
- Add a seeded integration test asserting that one completed N fertilize work order on barley produces `field.proteinInputs.proteinPct` and a graded `malting` lot at harvest, rather than testing `barleyProteinPctFromNitrogen` in isolation.
- Guard the no-protein branch with a named observation alert (`enablingTool: 'apply_fertilizer'`) rather than a silent `feed` fallback.

## Evidence

Source-verified: `crop-operations.ts:263-294`; `crop-nutrients.ts:100-123`; `crop-completion.ts:913-940,1118-1120`; `observability.ts:1128-1213`; `harvest.ts:333-378`; `state/foundation-seams.ts:27-34,208-213`; `state/invariants-foundation.ts:109-117`; caller traces across `src/` and `tests/`. Fixed-seed end-to-end probe unavailable (F-09).
