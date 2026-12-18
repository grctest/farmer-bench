# Gate 4 — Propagating

**Gate verdict: Partial.** The documented spread paths exist in source, but the +2% rotation legacy does not reach zoned successors and the wet/downgraded hay lot's path to buyers is narrowed by unit and refusal gaps.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_forage`/`sell_forage`, `plant_field` (successor), `settle_specialty_contract`, `manage_storage` (bin moves), `sell_spot` |
| Registration/availability predicate | phase-gated M/A/E |
| Handler | `applyHarvestCompletion` / `harvestZone`; `sell_forage` handler (`markets.ts:700-859`); `settle_specialty_contract` (`markets-specialty.ts:807`) |
| Engine mutation | Field/zone history append (`withHarvestHistoryOncePerCropYear`, `appendZoneHistory`); successor `managementQuality` reads `refinedRotationQualityFactor`; hay inventory and lot records; specialty contract settlement |
| Scheduler/Night caller | `advanceStoredCropQuality` and `applyCoStoredRiskIndexesNight` in `market-system.ts#createMarketSystem` |
| Persisted state | `field.fieldHistory` (last 4 seasons), `zone.priorCropHistory` (last 4), `inventory` hay lot, `storageQuality`, `extendedSystems.specialtyContracts` |
| Observation/alert | `forageAlerts` combustion; `namedDeadlines` for signed specialty deliveries (`observe-alerts.ts`); saleable-lot quality slices |
| Recovery action | terminate and rotate; sell forage; dry/aerate; test |
| Buyer/disposal gate | `sell_forage` wet-bale + `settledLotPriceCents`; `specialtyIdentityGates`; `contaminationDowngrade` |
| Ledger/NAV settlement | sale cash; combustion loss; no NAV for zoned stands |
| Exact source symbols | `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor`, `#refinedRotationQualityFactor`; `src/farmbench/engine/field-history.ts#legumePredecessorQualityCredit`; `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/engine/drying.ts#coStoredContagionUplift` |
| Evidence class | source-verified |

## Spread paths

| From → to | Path | Verified result |
|---|---|---|
| Alfalfa stand → follower stand (+2% rotation quality) | Harvest history row `alfalfa` → `refinedRotationQualityFactor(history, successor)` at `agronomy.ts:2038-2041`; also `legumePredecessorQualityCredit` in `field-history.ts:72-85` | Whole-field successor: yes, +2% when last crop is alfalfa and successor is not canola. Zoned successor: **no** — `advanceAllZones` passes no `quality`, so `managementQuality` defaults to 1 (`crop-zones.ts:815`). |
| Wet bale → shared hay storage | `baleForage` mints common `hay` inventory; co-stored lots get `coStoredMateRiskIndexes` from `applyCoStoredRiskIndexesNight`; moving the wet lot out costs `CO_STORAGE_ISOLATION_COST_CENTS` | Yes for grain storage risk stamps; forage barn lots are tracked by `ForageLotRecord`, and `advanceForageNight` spoils each hay lot separately. |
| Rejected/downgraded lot → buyers and cash | Bale grade cap → `effectiveGradeForLot` → `sell_forage` `settledLotPriceCents` → `cash`; specialty identity gates → `settle_specialty_contract` | Yes, but no alfalfa-specific hard refusal and direct channels' unit defaults to `bu` for a `t` lot. |
| Stand decline → follower field | `alfalfaStandAgeFactor` prices only the current stand; no persisted stand-health record survives to the successor (the 4-year expiry deletes the stand) | Partial: rotation credit survives; stand *decline* does not carry as stand health. |

## Notes

- `rotationQualityCreditEligibleSuccessor` excludes only `canola` (`crop-quality.ts:632-640`), so alfalfa's legacy is a real +2% for most successors.
- `ROTATION_PATHOGEN_HOST_GROUPS` has no alfalfa entry, so alfalfa-to-alfalfa pressure is same-crop only via `ROTATION_INTERVAL_YEARS.alfalfa = 3` (`crop-quality.ts:1680-1696`).
- At day 365 night of year 4 the stand is removed by `advanceFieldCrop` (`crop-completion.ts:1871-1879`) with no notice; the field history row remains, so the follower credit survives the stand itself.
