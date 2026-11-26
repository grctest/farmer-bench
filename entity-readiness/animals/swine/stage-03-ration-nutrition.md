# Stage 3 — Ration and nutrition, good and bad

**Stage verdict: Partially functional.** `SPECIES_RATIONS.swine.required` enumerates all four components, `evaluateRation` reports missing protein/mineral and cuts gain, `heatIntakeFactor` depresses intake, and ration/feed-hazard penalties reach persisted health/weight — but the whole discipline block is suppressed for an "unmanaged" herd, and the catalog feed list names `layer-ration` where the engine requires `fodder-roots`. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Four required components enumerated | source-verified | `engine/livestock-ration.ts#SPECIES_RATIONS.swine:84-88` | pass |
| Missing soy/mineral flagged and gain/health cut | source-verified | `livestock-ration.ts#evaluateRation:179-231` (`missing`, `outputMultiplier` 0.7/0.45); wired `livestock-husbandry.ts:203-218` | pass when managed |
| Silage substitute-only never covers protein+mineral balance | source-verified | `livestock-ration.ts:86-88, 218-230` | pass |
| Catalog feed list matches ration card | source-verified | `animals.json:99` = `layer-ration,cattle-grain,soy-meal,mineral-mix` vs `livestock-ration.ts:86` `cattle-grain,soy-meal,fodder-roots,mineral-mix` | **fail (SW-12)** |
| `heatIntakeFactor` depresses intake in heat | source-verified | `livestock-ration.ts:727-731`; `livestock-husbandry.ts:410-427` | pass when managed |
| 2.5 kg feed / 0.85 kg gain / 3.0 FCR arithmetic moves weight | source-verified | `animals.json:102`; `livestock-growth.ts#SPECIES_GROWTH_CURVES.swine:64-75`, `#dailyGainCeilingKg:169`, `#feedConversionAtWeight:183`; tick `livestock-tick.ts:831-1091` | pass |
| Colostrum passes through `COLOSTRUM_WINDOW_DAYS` | source-verified | `livestock-nutrition.ts:27, 323-342, 403+`; wired `livestock-tick-helpers.ts:17,306` | pass |
| Unrestricted water matters as much as feed | source-verified | `livestock-tick.ts#herdHasTickReserves:321-333`; `livestock.ts#updateLivestock:175` uses `min(feedSufficiency,waterSufficiency)` | pass |
| Bad practice produces a persisted deficit even without a care seam | source-verified | `livestock-husbandry.ts:180` no-op quiet path; `herd.feedLot?.components` undefined skips evaluateRation | **fail (SW-05)** |
| DON-mycotoxin feed refusal persists | source-verified | `livestock-health.ts#feedHazardHealthFactor:147-161`; wired `livestock-tick.ts:907-940` | pass |

## Public tool / action and exact schema

- `manage_livestock action:feed` — `herdId`, `inventoryLotId`, `quantityKg`, `components[]`, `rationId`, `bunkCmPerHead`, `transitionDays`, `moldRisk` (`livestock.ts:17`; handler `registry-livestock.ts#feedLivestock:302+`). A real kg inventory lot is required before feed reserves are credited (`care.ts#creditCareReserves:379`).
- `manage_livestock action:colostrum` / `minerals` / `reserves` — keys admitted in `COMMON_TOOL_ARG_KEYS`/fallback maps.
- `husbandry_task task=feed|water` — `herdId`, `inventoryLotId` (`tools/registry/animal-care.ts:219-289`).
- `buy_input` buys cattle-grain/soy-meal/fodder-roots/mineral-mix SKUs (`catalog/data/products/feed.json` notes fodder-roots is buyable).

## Registration / availability predicate

`manage_livestock` available when a herd exists (`livestock.ts:18`); `manage_water` same (`:45`); `husbandry_task` gated on herd existence (`animal-care.ts:223-224`). Feed tools are M/A/E.

## Handler

`feedLivestock` resolves a kg inventory lot, stamps `feedLot.components` + `lastRationChange*`, writes care ledger and credits reserves (`registry-livestock.ts:302-600`). `creditCareReserves` refuses to mint feed without an inventory lot (`care.ts:379-444`).

## Engine mutation

`herd.feedLot`, `herd.feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `herd.minerals`, `herd.colostrum`, `care` ledger; at tick, `feedQuality`, `feedKgPerHead`, `waterLPerHead`, `gainMultiplier`, `healthPct`, `avgWeightKg`.

## Scheduler / Night caller

`createLivestockSystem:332` → `advanceHerdForTick:536`; `herdDiscipline` invoked every phase at `livestock-tick.ts:595-625`, penalties applied at Night (`dHealth`, `dMortality`). Night domain passes `labor-system.ts#runNightDomainPasses`.

## Persisted state + invariants

`invariants-livestock.ts:24-110` bounds condition/feedQuality/waterQuality/colostrum/minerals; `invariants.ts:910-915` asserts non-negative feed reserves and value; `scoring.ts:458` counts feed reserve value in NAV.

## Observation / alert

`herdRationStatus` (`livestock-ration.ts:1185-1216`) publishes completeness/cover days/FCR; `observe-views.ts:1564-1733` publishes feed/water cover days; `careStatus` (`care.ts:232`) publishes due feed/water; `observe-alerts.ts:966` frozen-water alert. A missing-soy notice is produced only when `feedLot.components` exists (`livestock-husbandry.ts:211-217`).

## Ledger / NAV settlement

Feed inputs are paid through `buy_input` → inventory; feeding transfers inventory value into `feedReserveValueCents`; gain increase raises herd NAV via `livestockNavValueCents` delta (`scoring.ts:387-394`), but only when discipline is not suppressed.

## Exact source symbols

`livestock-ration.ts#SPECIES_RATIONS:57`, `#evaluateRation:179`, `#heatIntakeFactor:727`, `#herdRationStatus:1185`; `livestock-husbandry.ts#herdUnderManagement`, `#herdDiscipline:154` (`:180`, `:203-218`, `:410-427`); `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS:27`, `#giveColostrum:403`; `livestock-tick.ts#advanceHerdForTick:536` (`:907-940`); `registry-livestock.ts#feedLivestock:302`; `care.ts#creditCareReserves:379`.

## Gaps

- **SW-05 (High)** — `herdDiscipline` returns no-op `quiet` for an unmanaged herd, so a soy-free ration or heat wave is costless unless a feed/care seam was written.
- **SW-12 (Medium)** — catalog `feed` list names `layer-ration` instead of `fodder-roots`; an agent following the catalog buys the wrong SKU and is penalized by the engine card.
- **SW-07 (Medium)** — heat intake has no ventilation/density input.
