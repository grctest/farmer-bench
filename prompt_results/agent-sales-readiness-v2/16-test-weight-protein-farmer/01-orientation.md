# 01 — Orientation

## What the persona needs

Before planting or selling barley, the agent must be able to read three things: the realized / projected test weight and protein band for its crop, the published grade-to-price schedule (including the malting premium), and the enabling tool that will actually pay those bands.

## Docs intent

- [[crops.md#Crop quality and rotation memory]]: malting barley quality reads the 9–12.5% protein acceptance band; specialty bands are central-80 estimates.
- [[enterprise-economics.md#Chains and sale paths]]: `settledLotPriceCents` makes the engine's graded market quote authoritative; `GRADE_DISCOUNTS` is canonical, with `MALTING_PREMIUM_CENTS_PER_BU` 150 as a published premium.
- [[nutrient-herd-detail.md]]: `barleyProteinPctFromNitrogen` feeds the malting acceptance band.
- [[crops.md#Crops and soil#Harvest grading and settlement]]: the field observation publishes `qualitySplit.testWeight`; a lot's score is graded at harvest.

## Source trace

- `buildObservation` ([observe.ts](/workspace/farmer-bench/src/farmbench/engine/observe.ts)) calls `buildSalesObservationSlices` ([observe-views.ts:1574](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1574)).
- Each `saleableLots` row carries `grade`, `proteinPct`, `maltingProteinBandPct`, `testWeightLbPerBu`, `typicalTestWeightLbPerBu`, `moisturePct`, `gradeDiscountRate`, `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit` and `enablingTool` ([observe-views.ts:1749-1790](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1749)).
- `proteinPct` is read by `readGrainLotQuality` ([harvest.ts:994](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:994)) from the lot's top-level `proteinPct` or `harvestReport.proteinPct`.
- Pre-harvest, the field `explain.qualitySplit` publishes realized test weight ([observe-views.ts:4694](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:4694)), but **not** protein.
- The public read tools that do carry the quality schedule and the projected protein are `get_quality_schedule` ([quotes.ts:410](/workspace/farmer-bench/src/farmbench/tools/registry/quotes.ts:410)) and `get_field_status` ([observability.ts:782](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:782), `projectedGrainProteinPct` + `projectedGrainProteinHint`).
- `get_quality_schedule` returns `testWeight = grainTestWeightBand(cropId, quality)`, `gradeDiscounts`, `maltingPremiumCentsPerBu: 150` and `enablingTool: 'sell_spot'`.
- `get_field_status` computes `projectedGrainProteinPct` from the recorded `proteinInputs.proteinPct` or, when absent, from `barleyProteinPctFromNitrogen` with the field's soil N.
- `get_malting_n_guidance` ([observability.ts:2292](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:2292)) is the dedicated pre-season reader: response surface, rate band, timing uplifts, seed germination.

## Fixed-seed runtime evidence (`--seed 1`)

Probe `bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-quality-chain.ts`:

- `get_quality_schedule` for barley: `testWeight {testWeightLbPerBu: 50.2, minTestWeightLbPerBu: 46, topGradeFloorLbPerBu: 48}` at default quality 0.7, `maltingPremiumCentsPerBu: 150`, `gradeDiscounts.malting: 0`, `gradeDiscounts.feed: 0.12`, `enablingTool: "sell_spot"` → `OK`.
- `get_malting_n_guidance` for the seed-1 farm soil (`F-001`, soil N 95 kg/ha):
  - with `{}` → `OK`, but `soilNSupplyLbAc: 20` (the hard default, **not** the field's 84.8 lb/ac);
  - with `{fieldId: "F-001"}` or `{soilNSupplyLbAc: 85}` → `VALIDATION_ERROR` ("must NOT have additional properties") because the tool definition has no `inputSchema`.
- `get_field_status` at seed 1 day 1 (no barley stand): no protein/test-weight keys (expected — projection only exists while a barley stand is growing).

## What works

- `get_quality_schedule` publishes the canonical grade-discount table, the barley test-weight band, the 9–12.5% malting band via `get_malting_n_guidance` (`targetProteinPct: [9, 12.5]`) and the published malting premium.
- After harvest, `get_observation`'s `saleableLots` row carries `proteinPct`, `maltingProteinBandPct`, `testWeightLbPerBu` and the engine quote — **if** the lot survives the 4-row slice (see F6).
- `get_field_status` exposes `projectedGrainProteinPct` and the malting band for a growing barley stand.

## What is broken or missing for an agent

1. **`get_malting_n_guidance` cannot accept field or soil arguments (High).** The tool has no `inputSchema`, so the dispatcher rejects `fieldId`, `soilNSupplyLbAc` and `nitrogenTiming` (`VALIDATION_ERROR`), even though the handler reads all three. The agent is stuck with the default `soilNSupplyLbAc: 20`, which produces a response surface ~1.4 protein points below the true field (protein at 0 N is 8.62 instead of 10.05 on this soil). Fix: declare the schema.
2. **Observation sales slice hides the barley lot (Medium).** `saleableLots` is capped at 4 ids sorted by id, and the farm opens with 4 consumable lots (`diesel`, `layer-ration`, `straw-bedding`, `spare-parts`). A harvested barley lot (`L-...`) sorts after them and is dropped with no dropped counter; `buyerTerms` is also the first slice pruned by the 900-character budget (`SALES_SLICE_CHAR_BUDGET`). So the main observation does not show the protein/test-weight row of the lot the agent just harvested. Fix: rank/prioritise saleable grain lots, exclude zero-value consumables, add a `saleableLotsDropped` count, and keep a compact buyer-terms pointer.
3. **Pre-harvest protein is not in the observation (Low).** `buildObservation`'s field record has no protein field; an agent must know to call `get_field_status`. `explain.qualitySplit` publishes test weight only.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **partially working** — the published schedule and the tools exist, but the guidance tool rejects its documented inputs and the observation slice drops the harvested barley lot.
