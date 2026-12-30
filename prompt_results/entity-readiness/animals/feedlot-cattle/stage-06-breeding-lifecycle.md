# Stage 06 — Breeding and lifecycle timing (too early / too late)

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | `SPECIES_GROWTH_CURVES.feedlot`: 380 kg placement → 650 kg market, 180 d, 1.5 kg/d ceiling, FCR 6, lifespan 540 d | source-verified | `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | Pass |
| Exposed | `FEEDLOT_PURCHASE_WEIGHT_KG = 380` shared by buy, cohort and tick | source-verified | `livestock-growth.ts:44`; `livestock-health.ts#COHORT_START_WEIGHT_KG`; `livestock.ts#CALIBRATED_START_WEIGHT_KG` | Pass |
| Exposed | Calibrated baseline: 180 d, FCR 6, mortality 0.0002/day, manure 20 kg/head/day | source-verified | `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.beef_feedlot` | Pass |
| Executed | `advanceHerdForTick` uses `calibratedFeedConversionRatio('feedlot')` and the 1.5 kg ceiling per tick; 380→650 reachable ~day 162 | source-verified | `livestock-tick.ts:1528-1533`; `finalizeHerdTick`; `cohortGrowthPotentialKg` | Pass |
| Executed | `daysSinceBirth` starts at 180 (wean floor) and increments +1/Night | source-verified | `buyLivestock`; `advanceHerdForTick:1040` | Pass |
| Executed | `cattlePhaseForAgeDays`: starter ≤90, grower ≤365, finisher >365 | source-verified | `livestock-ration.ts#cattlePhaseForAgeDays` | Pass (definition) |
| Executed | `herdDiscipline` compares `feedLot.phase` to the age-derived phase and applies 0.8/0.6 | source-verified | `livestock-husbandry.ts:340-360`; `livestock-ration.ts#cattlePhaseGainFactor` | Pass (mechanic live) |
| Effective | A 180-day finish starting at age 180 ends at age 360 → `grower`; `finisher` is never entered during the finish | source-verified | arithmetic on `cattlePhaseForAgeDays` | **Fail — FL-03** |
| Effective | A caller who declares starter→grower→finisher is penalised 0.8 for starter and 0.8 for finisher | source-verified | `cattlePhaseGainFactor` | **Fail — FL-03** |
| Effective | Omitting `phase` on every feed bypasses the phase penalty entirely | source-verified | `herdDiscipline` returns factor 1 when `feedLot.phase === undefined` | **Fail — FL-03** |
| Exposed | Feedlot is excluded from breeding; breed/sync/embryo rejected | source-verified | `advanced-reproduction.ts#breedable`; `livestock-breeding.ts#FEEDLOT_NOT_BREEDABLE`; `herdBreedingSpecies` | Pass |
| Executed | Legacy bred feedlot is normalised to `open` on Night; no calves added | source-verified | `livestock-breeding.ts#advanceHerdGestation` (line ~264) | Pass |
| Executed | Too-early sale is allowed on live outlets but yields lower weight value; processor path refuses `NOT_READY` | source-verified | `markets.ts` `cullClassForHerd` check; `sellLivestock` | Pass |
| Executed | Holding past market triggers a bounded 5% late-sale haircut (state-derived `lateSaleFeedWaste`) | source-verified | `livestock-processing.ts#applyLateSaleDiscountCents`; `livestock-sale-gate.ts` | Pass |
| Exposed | Weaning is explicitly refused for feedlot stock | source-verified | `livestock-growth.ts#weanEligibility` | Pass |

## Trace

- Purchase age: `buyLivestock` → `feedlotPurchaseAgeDays = max(180,
  ageFromWeightDays(380)≈43) = 180`; `ageDays = 180`.
- Age increment: `daysSinceBirth` increases by 1 on each Night pass
  (`advanceHerdForTick:1040`).
- Phase expectation: `herdDiscipline` computes
  `expected = cattlePhaseForAgeDays(herd.daysSinceBirth)`.
  At 180–360 days the expectation is `grower`. The `finisher` band begins at
  366 days, i.e. ~6 days after a 180-day finish ends.
- Penalty: `cattlePhaseGainFactor(declared, expected)` = 1 (same), 0.8 (one
  band off), 0.6 (two bands off). Undefined `feedLot.phase` → 1.
- Growth: each of four ticks/day draws 2.5 kg/head → `feedConversionGainKg`
  0.4167 kg; `finalizeHerdTick` multiplies by `discipline.gainMultiplier` and
  caps at `cohortGrowthPotentialKg`.
- Market readiness: `cullClassForHerd('feedlot')` requires weight share
  [0.7, 1.4] and health ≥60. Elsewhere a pen can be sent to a live outlet early
  at its current weight; `send_to_processing` returns `NOT_READY` below 70% of
  650 kg (455 kg).

## Gap

**FL-03 (High)** — the documented starter→grower→finisher sequence is not
traversable in a 180-day finishing window because the phase bands use absolute
age from birth (purchase age 180) rather than days on feed. See
[findings-and-fixes.md](findings-and-fixes.md#fl-03).

## Verdict

**Partially functional** — growth, feed conversion, mortality and the phase
penalty mechanic are live, but the phase sequence is misaligned with the
feedlot lifecycle and the penalty is optional.
