# Verification - broilers

Runtime: **not re-probed**. No dispatcher probe, test, lint, typecheck, `lat check`
or live provider was run. Every check below is source-derived or committed-artifact.

## Run identity

Seed `1` (repeats `2`, `3` specified), ruleset `standard`, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730 for carry-over). No seeded draws were executed.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Broiler housing cap is 2,500 and the buy cap matches the tick cap | consistent | `livestock-constants.ts#HERD_HOUSING_CAPS`; `registry-livestock-sales.ts#HERD_CAPACITY_CAPS` (:1675) |
| 2 | `checkHousingCapacity` refuses assigned + incoming > capacity | consistent | `housing.ts#checkHousingCapacity` (:672-689) |
| 3 | Broiler phase boundaries are 21/42 and inclusive | 21 -> starter, 42 -> grower (off-by-one per B-03) | `livestock-ration.ts#broilerPhaseForAge` (:120-128) |
| 4 | `meatChickenGrade` FCR bands 2.2/2.6 vs max live FCR 2.16 | both bands unreachable | `livestock-processing.ts` :919-927; `livestock-growth.ts` :194-205 |
| 5 | Brooder chore set point vs target | days 4-20 set below target-3 (cold) | `species-husbandry.ts` :329-337; `livestock-ration.ts` :662-690 |
| 6 | Brooder expiry touches only `speciesDetail` | top-level field survives | `species-husbandry.ts` :961-970; `livestock-husbandry.ts` :452-459 |
| 7 | Ammonia source | `predation.beddingConditionPct` only | `livestock-husbandry.ts` :1919-1941 |
| 8 | Litter chore source | `speciesDetail.litterConditionPct` only | `species-husbandry.ts` :338-344 |
| 9 | Batch head reconciliation | only on removal | `livestock-value.ts` :90-134 |
| 10 | Hatchery cost posting vs herd value | `livestock` debit, no herd value | `poultry.ts` :91-110, :361-375, :496-521 |
| 11 | Processor slip capacity is finite and per-day | `max(largest herd, min(500, ceil(0.6*total)))` | `livestock-processing.ts#processorDailyCapacity` (:75-97) |
| 12 | Slot booking refuses over-capacity before head removal | `processorDeliveryAcceptance` "processor capacity booked" | `livestock-processing.ts` :985-998; `markets.ts` :1715-1749 |

## Replay and year-boundary assertions

- Replaying the same Night cannot double-post disposal fines: `disposalCompoundedMovementIds`
  is a persisted single-writer set (`livestock-husbandry.ts#advanceDisposalCompounding`).
- Replaying a processing delivery cannot remove head twice: the lot carries
  `sourceHerdId`/`headAlreadyRemoved` (`livestock-value.ts#processedLotProvenance`).
- Year rollover does not reset herd health, weight, disease days, treatments,
  movement history or poultry batch phases; no reset branch exists in
  `advanceHerdForTick` or the poultry Night pass.
- A broiler batch id embeds year and day, so a new year cannot collide with an old
  batch id; the incubator cap counts only pipeline batches after `compactPoultryBatches`.

## Explicit non-reprobed statements

- 365/730-day batch outcomes, mortality totals, equilibrium weights and processor
  payouts are source-derived only.
- Per-bird SEIR above the 250 sentinel cap is bounded by the published fallback and
  was not exercised.
- The natural poultry HPAI draw (`realism_v1`, annual risk 0.001) was not sampled.
- Economic viability (support cost vs margin) is not asserted.
