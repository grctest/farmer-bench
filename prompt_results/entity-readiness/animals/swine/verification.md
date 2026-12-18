# Verification - swine re-audit

**Entity:** `swine`. **Date:** 2026-12-18 (run calendar day 1 of this audit).
**Overall verdict:** Partially functional. **Technical:** partially functional.
**Economic:** negative for buy-to-finish, approximately break-even for a
one-farrow sow-piglet year on source arithmetic. **Runtime:** not re-probed.

## Method

Source-first, as the prompt requires. I read the design documents named in
section 1 (all non-test files under `lat.md/`, plus root `README.md` and
`CHANGELOG.md` were consulted; the swine-relevant pages read in full were
`livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`,
`compliance-trade.md`, `weather.md`, `catalog.md`, `tool-catalog.md` and
`tool-domains.md`), then re-derived reality from current `src/` code. Direct
reads were used instead of `lat locate`/semantic search.

The earlier report folder `prompt_results/entity-readiness/animals/swine/` was
from a prior pass (a 23-line findings skeleton). It was treated as
**historical** only and has been overwritten with this pass's findings. Prior
finding IDs were kept where the issue still exists (SW-02) and marked resolved
where current source proves the fix (SW-01, SW-03, SW-04).

## What was run

Nothing. Under the operator's hard constraints I did **not** run:

- `bun test` or any unit/integration test;
- `bun run check` or any lint/typecheck/check chain;
- a live model provider or agent loop;
- a public-dispatcher probe (optional, and only with explicit authorization,
  which was not given).

Therefore **no claim in this report is runtime-probed**. All behavioral claims
are source-derived; economic figures are source arithmetic and are not a
simulated ledger.

## What was verified from source

| Area | Symbols re-read | Result |
|---|---|---|
| Catalog identity | `catalog/data/animals/animals.json` swine row; `catalog/animals.ts#parseAnimalCatalog`; `catalog/schemas.ts#ANIMAL_IDS` | `swine` is a closed animal id at 30,000c/head, 2.5 kg feed, 8 L water, 1.5 kg manure, 114-day cycle |
| Acquisition caps | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS`, `#buyLivestock`; `livestock-constants.ts#HERD_HOUSING_CAPS`, `#MAX_SOW_HEAD` | 100-head and 8-sow bounds enforced; sow value stamped but unused |
| Housing | `housing.ts#HOUSING_KINDS`, `#checkHousingCapacity`, `#herdHousingSeams`, `#assertHousingInvariants`; `registry/housing.ts` | Unknown/full housing rejected; cap is the tick density denominator |
| Ration | `livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`, `#heatIntakeFactor`; `registry-livestock.ts#feedLivestock` | Four components required; component debits real; silage substitute weakens the penalty |
| Growth and weaning | `livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg`, `#weanEligibility`, `#weanedSaleProductId`; `livestock-health.ts#cohortGrowthPotentialKg`; `livestock.ts#CALIBRATED_CAP_WEIGHT_KG` | 1.5/7/140 kg curve exists, but purchase age 180 and the 140 kg cap bypass it; wean floor is 2.45 kg against the herd average |
| Breeding | `livestock-breeding.ts#BREEDING_WINDOWS`, `#advanceHerdGestation`, `#gestationLossProbability`, `#thiConceptionPenalty`; `registry-livestock-husbandry.ts#breedLivestock`; `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` | 240 d / BCS 2.5 gate, 114-day gestation, 10-head litter, 160-day farrowing interval, colostrum window all live |
| Health and reportables | `livestock-reportable.ts#SWINE_REPORTABLE_PATHOGENS`, `#orderStandstill`, `#insideStandstillRadius`; `livestock-disease.ts#advanceHerdDisease`; `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#feedHazardHealthFactor`; `livestock/call-vet.ts#callVetLivestock`; `registry-livestock-followups.ts#reportDiseaseFollowup` | ASF/PRRS persist 30 days and block sale; vet visit clears them early; ASF/PRRS are never naturally introduced |
| Products and grading | `livestock-processing.ts#swineCarcassGrade`, `#swineCarcassGradeForHerd`, `#processorDeliveryAcceptance`, `#processorTransportSettlement`, `#applyLateSaleDiscountCents`; `livestock-sale-gate.ts#livestockSaleGate`; `markets.ts` processing branch; `animal-care.ts#process_livestock`; `registry-livestock-sales.ts#sellLivestockProduct` | Grade and gates are state-derived; 75c/lb x 0.74 dressing; piglet 5,000c/head only from weaned lots |
| Cull | `livestock-cohorts.ts#cullClassForHerd`; `livestock-ration.ts#cullPriceCurve`; `registry-livestock.ts#cullQuoteForHerd`, `#sellLivestock` | `aged_sow` class from 900-day lifespan and 0.4 replacement; distinct from prime pork; no swine maturity/late gate |
| Chores | `care.ts#CARE_TASK_SPECS`, `#recordCareTask`, `#creditCareReserves`; `animal-care.ts` `husbandry_task`; `herd-work.ts#recordDirectHerdChore` | Tasks bind phase capacity, charge once, persist, never mint feed/animals |
| Manure | `livestock-tick.ts` manure accrual and swine handling block; `registry/manure.ts#applyManure`; `manure-storage.ts#removeManureFromPool`, `#drawManureFromStorage`, `#advanceManureStorageNight`; `manure-invariants.ts` | 1.5 kg/head/day; application credits field nutrients once; storage mass conserved |
| Death/disposal | `livestock-tick-helpers.ts#settleMortality`; `livestock-husbandry.ts#advanceDisposalCompounding`, `#disposalCompoundCharge`; sale-gate deadstock branch | Mortality writes off value once; deadstock unsellable; disposal compounding is durable |
| Invariants/NAV | `state/invariants-livestock.ts#assertLivestock`; `state/manure-invariants.ts`; `scoring.ts` (`livestockNavLines`); `livestock-value.ts#livestockNavValueCents` | Herd value and weaned premium enter NAV; invariants bound reserves, sow count and storage |

## Known limitations of this pass

- No runtime behavior was observed; a dispatcher path could still fail at
  runtime for reasons source reading cannot show.
- Some subsystem traces are bounded to the swine-relevant symbols rather than
  every line of the full engine (for example the complete processor settlement
  body and the full Night tick).
- Economic figures use catalog base prices and the model's own per-head intake;
  they are arithmetic, not a simulated ledger, and exclude labour and
  (currently unposted) housing cost.
- Nutrient values for manure are marked provisional by the catalog itself.
- The persona record (seed `farmbench-swine-audit-01`, realism_v1, individual
  detail, standard opening, 365 days) is recorded for reproducibility, but no
  run was executed under it.

## Per-stage evidence summary

| Stage | Primary evidence class | Runtime probe |
|---|---|---|
| 1 Identity/acquisition | source-verified | none |
| 2 Housing/siting | source-verified | none |
| 3 Ration/nutrition | source-verified | none |
| 4 Weather/thermal | source-verified | none |
| 5 Health/biosecurity | source-verified | none |
| 6 Breeding/lifecycle | source-verified | none |
| 7 Daily chores | source-verified | none |
| 8 Products/grading | source-verified | none |
| 9 Sell/cull | source-verified | none |
| 10 Manure | source-verified | none |
| 11 Death/disposal | source-verified | none |
| 12 Profit/invariants | source-verified arithmetic | none |
