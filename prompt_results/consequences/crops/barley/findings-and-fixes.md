# Findings and fixes — barley

Severity per the shared consequence contract. All findings are **source-verified** unless stated; none was runtime-probed (no probe authorized). Dynamic field, zone and lot ids are named as patterns (`F-001`, `L-<fieldId>-<zoneId>-barley-Y<year>`, `L-<orderId>`), never invented.

## Resolved since prior audit

| Prior finding | Status | Implementing symbol / reason |
|---|---|---|
| F1 (High) — unharvested barley writes no carry-over marker | **Still open** | `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` still lists only `pumpkin` and `dry_bean`. Re-reported as current F9. |
| F2 (Medium) — protein acceptance band has historical drift | **Resolved (documentation authority)** | `src/farmbench/engine/crop-quality.ts#MALTING_PROTEIN_BAND_PCT:1903` is the single 9–12.5% authority consumed by `maltingBarleyQuality:1930`, `maltingContractClaimStatus` (`specialty-contracts.ts:456`), `settle_specialty_contract` (`markets-specialty.ts:1439`) and `get_field_status` (`observability.ts:759`). No 11.5–13.5% band remains in source, so there is nothing to average. |
| F3 (Low) — no lot-level dryer-temperature warning for barley | **Partially resolved; still open** | `src/farmbench/engine/drying.ts#planDryerBatch:1096` now returns `heatDamageShare` and `maxDryingAirTempC`, and `manage_storage` discloses both (`src/farmbench/tools/registry/storage.ts:1465-1469`). The barley-specific 43 °C malting ceiling from `grain-handling.json:113` is still not consumed (`maxDryingAirTempCForCrop` returns 60 for barley); re-reported as current F7. |
| Prior gate verdicts (Gates 1–4, 7–9 marked Pass) | **Superseded, not resolved** | Those gates traced whole-field completion handlers. The canonical opening is zoned ("Realism zones are unconditional", `src/farmbench/engine/scenario.ts#attachRealismZonesToField:414`, `#buildStartingState:731`), so the scheduler runs the zone commit path (`scheduler/index.ts:2644-2706`) and the whole-field malting/protein/germination code is not reached. Current Gate 1–4 and 8 verdicts are Partial. |
| Prior Gate 5 (Partial) | **Confirmed** | Stand and bin state survive rollover; the unharvested marker is still absent. |

## F1 (Critical) — The canonical zoned path drops the malting-barley protein, grade and germination chain

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest:307-685` has no `maltingBarleyQuality`, no `barleyProteinPctFromNitrogen`, no `proteinPct`/`germinationPct`/`fusariumRejected` on the lot; `src/farmbench/engine/crop-zones.ts#harvestZone:1414-1424` builds a `harvestReport` without them. `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones:519-582` never writes `field.proteinInputs` (only `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder:618-659` does).
- **Caller chain:** `plant_field` → `createPlantingWorkOrder:828` → `createZonedPlantingWorkOrder:1800`; `fertilise_field` → zoned fertiliser order → `applyZoneDECommit` case `fertilize` → `applyFertilizerToZones` (`crop-zone-commit.ts:1286-1433`); `harvest_field` → `createZonedHarvestWorkOrder:675` → `applyZoneDECommit` case `harvest` → `settleZonedHarvest`. All orders carry `zones`, and the scheduler skips whole-field `applyCropWorkOrderCompletion` for them (`scheduler/index.ts:2674-2678`).
- **Before/after:** before, `field.proteinInputs` absent and lot has no protein/germination; after harvest, the lot is graded from moisture/test weight/DON only, `harvestReport.proteinPct` stays undefined. A later `settle_specialty_contract` on a signed `malting_barley` contract returns `MALTING_SPEC_REQUIRED` (`markets-specialty.ts:1430-1453`), and even with a report it requires `lot.grade === 'malting'` (`:1476-1480`), which the zoned ladder never produces.
- **Ledger/NAV:** the 150 ¢/bu malting premium (14,250 ¢/ac at 95 bu/ac) is never posted; NAV carries the lot at the lower feed/US-number value. N and drying costs are still posted.
- **Severity:** Critical. This is the prompt's central malting consequence and it is unreachable in the standard opening.
- **Exact fix:** extract one `maltingHarvestFactors({ proteinInput, germinationPct, stand, donRiskPct, fusariumRejected })` helper in `crop-quality.ts`, call it from both `applyHarvestCompletion` and `settleZonedHarvest`, stamp `proteinPct`/`germinationPct`/`fusariumRejected` on the zoned lot and report; record N passes in a field-level accumulator from `applyFertilizerToZones` (same timing weighting as `barleyProteinPctFromNitrogen`).
- **Negative regression:** on the standard opening, `plant_field` barley, `fertilise_field` 120 lb/ac N as top dress, `harvest_field` → assert `lot.harvestReport.proteinPct` is defined and `lot.grade` can be `malting`; then `sign_specialty_contract programmeId=malting_barley`, file documents, `settle_specialty_contract` → must not return `MALTING_SPEC_REQUIRED`.
- **Positive regression:** the same plan on a zone-less fixture must produce the same protein and grade as the whole-field path (byte-equal lot fields except dynamic ids), proving one authority.

## F2 (High) — `settle_elevator` pays a malting premium from a frozen harvest report, ignoring grade and contract

- **Where:** `src/farmbench/tools/registry/logistics.ts#settle_elevator:1826-1865`. The condition is `lot.grade === 'malting' || lot.grade === 'feed'`; `specsMet` comes from `maltingContractClaimStatus` (`specialty-contracts.ts:456-495`) reading `lot.harvestReport.{proteinPct,germinationPct}`, `lot.moisturePct`, `lot.donRiskPct`, `lot.fusariumRejected`. It ignores `effectiveGrade` (computed at `:1741-1753`) and requires no signed `malting_barley` contract.
- **Caller chain:** `settle_elevator` tool → lot must be at the elevator (`haul_load` + `schedule_delivery`) → `sellSpotLot(..., priceIsStateDerived=true)` (`:1923-1939`).
- **Before/after:** a legacy `feed` lot with report protein 11%, moisture 12%, germination 96% settles at `settledPrice + 150` ¢/bu. A lot capped to `sample` by bin mixing, inspection reveal or a storage mycotoxin index still receives the premium because only `lot.grade` is read. The premium is folded into the price and has no ticket line (`:1990-2001`).
- **Ledger/NAV:** cash and marketing post the inflated amount; the ticket reconciles to that cash, so the variance check cannot catch the grade mismatch. NAV moves with cash.
- **Reachability:** only lots whose harvest report carries protein and germination, which in this tree is the legacy whole-field harvest; zoned lots cannot satisfy `specsMet`. Latent in the canonical opening.
- **Severity:** High.
- **Exact fix:** delete the generic-elevator uplift or gate it on `lot.harvestReport.contractSettlementMode === 'contract'` plus a persisted `malting_barley` signed contract and `effectiveGrade === 'malting'`; recompute germination from `lot.germinationPct` with elapsed holding decay, never the frozen report; print the premium as its own `SettlementTicketLine`.
- **Negative regression:** mint a `feed` lot (protein 13%) with a report saying 11% and germination 96; `settle_elevator` → must pay no more than the feed grade quote and must not add 150.
- **Positive regression:** a `malting` lot with a signed contract and effective grade malting settles at market + 150 exactly once, with a `malting_premium` ticket line and reconciled cash.

## F3 (High) — Germination decay never reaches a malting/feed lot

- **Where:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:1522-1543` returns inside the `lot.grade === 'malting' || lot.grade === 'feed'` branch before `decayedGerminationPct` at `:1557-1567`. At sale, `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs:203-231` never supplies `holdingDays`, so `cropQualityRefusal` (`crop-quality.ts:2374-2394`) always computes decay over zero days.
- **Caller chain:** Night agronomy `advanceStoredCropQuality` (`agronomy.ts:2196`) → lot grade/storage; sale `settledLotPriceCents` → `cropQualityRefusal`.
- **Before/after:** a 96% germination lot at 16% moisture held 60 days should read about 86% germination (5 points/30 days) and fail the 95% malting gate; instead the lot keeps 96% and its malting claim until `grainGradeAfterStorageDays` drops it at 180 effective days (120 real days for storage-sensitive barley).
- **Ledger/NAV:** up to 120 days of malting premium/value retained after the physical gate should have failed.
- **Severity:** High.
- **Exact fix:** compute `storedGermination` before the malting/feed early return and write it with the regraded lot; add `holdingDays` (from `storageQuality.storedYearIndex/Day`) to `lotQualityPricingInputs`.
- **Negative regression:** `germinationPct 96`, `moisturePct 16`, storage record 60 days, grade `malting` → Night must persist germination ≤ 86 and the sale must resolve `feed`.
- **Positive regression:** `germinationPct 96`, `moisturePct 12`, 60 days → germination stays > 95 and the malting claim survives.

## F4 (Medium) — Harvest germination is the planted seed's, not the harvested crop's; barley has no sprout-damage path

- **Where:** `src/farmbench/engine/crop-completion.ts#resolvedSeedGerminationPct:381-399` (base from the seed lot, default 96) is passed as `harvestGerminationPct` at `crop-completion-harvest.ts:973-998,1420`; `sproutDamagePctForHarvest` is applied only to `winter_wheat` (`crop-completion-harvest.ts:1333-1346`; `harvest.ts:626-641`).
- **Caller chain:** `harvest_field` → `applyHarvestCompletion`; in the standard opening the zoned path does not use this at all, but the same seed-derived logic exists in the whole-field path.
- **Before/after:** a barley crop harvested at 20% moisture after rain still stamps germination 96 (or the seed lot's value); wet harvest cannot lower it.
- **Ledger/NAV:** no malting loss from wet harvest through germination; only DON and moisture docks apply.
- **Severity:** Medium (one of the two malting gates is not a consequence of the crop).
- **Exact fix:** derive harvest germination from harvest condition (moisture above the grain-handling typical band, days delayed, rain) with a clamp, as wheat's sprout path does, and keep the seed-lot factor for planting only.
- **Negative regression:** harvest barley at 20% moisture, 10 days late, rain at cut → `lot.germinationPct < 95` and grade `feed`.
- **Positive regression:** timely dry harvest → germination ≥ 95.

## F5 (Medium) — Fusarium inoculum ignores the preceding cereal's host-group pressure

- **Where:** `src/farmbench/engine/crop-zones.ts:1940-1945` sets inoculum to `(fieldHistory where cropId === stand.cropId).length / 3`. `rotationPathogenPressure` (`crop-quality.ts:1722-1749`) is used only in `refinedRotationQualityFactor:675` and grid quality (`spatial/grid-tick.ts:982`), never in infection pressure or DON.
- **Caller chain:** agronomy zone telemetry → `stand.infectionPressure` → `harvest_field` → `donRiskPct` (`crop-completion-harvest.ts:1147-1164`; `crop-zone-commit.ts:487-499`) → `donAdjustedMycotoxinRisk` → sample refusal.
- **Before/after:** barley after winter wheat with no barley history gets inoculum 0; after three barley years it gets 1. The shared `sorghum_small_grain` host group (`crop-quality.ts:1652-1663`) does not raise DON.
- **Ledger/NAV:** a preceding cereal does not raise DON rejection or the sample cap; only the quality factor (≤8% haircut) moves.
- **Severity:** Medium.
- **Exact fix:** set `inoculum: Math.max(sameCropCount / 3, rotationPathogenPressure(history, stand.cropId))` in the infection-pressure call.
- **Negative regression:** barley after winter wheat, skip the heading fungicide, wet canopy → `donRiskPct` strictly greater than the same weather after a clean rotation.
- **Positive regression:** clean rotation, same weather → lower DON and malting preserved when sprayed at head.

## F6 (Medium) — `proteinInputs` is never cleared, so a prior barley season prices the next

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges:404-473` removes only `cropStand`; `src/farmbench/engine/crop-operations.ts:618-659` accumulates into `field.proteinInputs`; no clear exists anywhere in `src/farmbench` (grep for `proteinInputs` shows no reset).
- **Caller chain:** harvest completion → next season's `fertilise_field`/`harvest_field` reads the stale record at `crop-completion-harvest.ts:978-1007`.
- **Before/after:** year 1 with heavy N (protein 14%, feed) leaves year 2 barley at 14% even with no N; year 1 low N (malting) can keep year 2 malting with no N. Only the stale `proteinPct` is read, while the observation fallback (`observability.ts:743-753`) recomputes from current soil N, so the readout can disagree with settlement.
- **Ledger/NAV:** wrong malting premium/feed haircut for the whole next season.
- **Severity:** Medium (whole-field path only; zoned path never writes it).
- **Exact fix:** clear `proteinInputs` when `cropStand` is cleared at harvest and when a new crop is planted.
- **Negative regression:** year 1 top-dress 150 lb/ac N → feed; year 2 barley with 0 N → protein must reflect current N, not 14%.
- **Positive regression:** year 1 in-band malting; year 2 150 lb/ac N → must become feed.

## F7 (Medium) — The published 43 °C malting drying ceiling is not consumed

- **Where:** `src/farmbench/engine/drying.ts#maxDryingAirTempCForCrop:1908-1912` special-cases only `dry_bean` (35 °C) and returns `MAX_DRYING_AIR_TEMP_C` (60) for barley; `grain-handling.json:113` publishes 43 °C for barley. `effectiveDryingAirTempC:1920-1928` reads persisted dryer state, and no tool writes `dryer.airTemperatureC`, so the dryer runs at 60 °C and `cropHeatDamageShare:1956-1977` returns 0.
- **Caller chain:** `manage_storage dry_batch` → `planDryerBatch(..., { dryingTempC, cropId })` → `dryGrainLot`; Night dryer automation (`automation-effects.ts:834-855`).
- **Before/after:** drying malting barley at 50 °C causes no heat damage and no germination loss, although it is above the catalog 43 °C limit.
- **Ledger/NAV:** malting quality retained after an over-temperature dry; no discount.
- **Severity:** Medium (the `overheated` stamp also gates germination decay, F3).
- **Exact fix:** add a per-crop `max_drying_air_temp_c` to the grain-handling profile (barley 43), read it in `maxDryingAirTempCForCrop`, price heat damage above it, and expose a bounded dryer-temperature setter if the persisted field is meant to be used.
- **Negative regression:** dry barley at 50 °C → `heatDamageShare > 0` and germination loss.
- **Positive regression:** dry at 40 °C → zero heat damage.

## F8 (Medium) — Zoned planting applies only the legacy timing slope

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone:493-529` uses `plantingDateYieldFactor` and omits `calibratedPlantingYieldFactor`, `finalPlantingCoverage` × `FINAL_PLANTING_VOID_FACTOR`, `unharvestedCarryoverFitnessFactor`, the mulch-before-cultivate bonus and herbicide carryover, all of which the whole-field `applyPlantCompletion` applies (`crop-completion.ts:835-868, 985-1019`).
- **Caller chain:** `plant_field` → `createZonedPlantingWorkOrder:1800` → `plantZone`.
- **Before/after:** on the standard opening, a May 20 barley planting takes the 0.005/day legacy slope but not the 0.7 final-planting void or the calibrated 0.01/day tier; an unharvested prior year costs nothing; mulch earns nothing.
- **Ledger/NAV:** over/under-stated stand yield potential and therefore NAV and harvest value.
- **Severity:** Medium.
- **Exact fix:** share one `plantingFitness(...)` helper between `applyPlantCompletion` and `plantZone` (calibrated tiers, final coverage, carry-over, mulch, herbicide).
- **Negative regression:** zoned vs zone-less plant on the same day after an unharvested year → identical fitness and both < 1.
- **Positive regression:** on-time clean planting → fitness 1 on both paths.

## F9 (Medium) — Unharvested barley writes no carry-over marker (prior F1)

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-693`; consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; scheduler reader `src/farmbench/engine/scheduler/carry-over.ts#carryOverFieldMarkers:30-62`.
- **Before/after:** a barley planting row with no yield produces no marker; the successor's fitness is exactly 1.
- **Ledger/NAV:** no carry-over haircut; the stand still blocks the field.
- **Severity:** Medium.
- **Exact fix:** add `barley` (and the other small grains that share the host group) to the marker table, or document explicitly why only pumpkin/dry bean qualify.
- **Negative regression:** plant barley, never harvest, roll over, plant barley or wheat → fitness < 1.
- **Positive regression:** harvest, roll over → fitness 1.

## F10 (Medium) — Zoned harvest writes no harvest summary

- **Where:** `upsertHarvestSummary` is called only from the whole-field completions `src/farmbench/engine/crop-completion-harvest.ts:1704-1734` (grain) and `src/farmbench/engine/crop-completion.ts:1663-1681` (flower cuts); `src/farmbench/engine/crop-zone-commit.ts:1006-1260` never writes one.
- **Caller chain:** `harvest_field` → zone commit → `manage_harvest status` reads `harvestSummaries` (`harvest-logistics.ts`).
- **Before/after:** a standard zoned harvest leaves the year recap empty; the `fieldId:cropId:yearIndex` invariant sees no row.
- **Ledger/NAV:** none (observation/reporting).
- **Severity:** Medium.
- **Exact fix:** call `upsertHarvestSummary` from the zone harvest commit with the zone lot, acres, revenue and cost.
- **Negative regression:** zoned harvest → `manage_harvest status` must contain the field/crop-year row.
- **Positive regression:** the row's `netCents === revenueCents − costCents` and a duplicate completion does not append a second row.

## F11 (Low) — `deliver_to_coop` accepts barley that the `coop_contract` channel excludes

- **Where:** `src/farmbench/catalog/data/markets/markets.json:43-61` (no `barley` in `coop_contract.crop_ids`); `src/farmbench/tools/registry/community.ts#deliver_to_coop:511-875` accepts any bushel lot and pays `channel.price_premium_pct` (2%).
- **Before/after:** barley delivered to the co-op receives a premium and patronage although the catalog channel does not list it.
- **Ledger/NAV:** balanced cash/equity patronage postings; co-op equity NAV.
- **Severity:** Low.
- **Exact fix:** gate `deliver_to_coop` on `channel.crop_ids.includes(lot.productId)` (return `UNSUPPORTED_CROP`) or add barley to the channel row if intended; persist and check the settlement ticket id.
- **Negative regression:** `deliver_to_coop` with a barley lot → must be refused (or explicitly listed).
- **Positive regression:** corn delivery still succeeds and posts patronage once.

## F12 (Low) — A signed malting contract does not count as an open buyer contract at harvest

- **Where:** `src/farmbench/engine/crop-completion.ts#hasOpenContractForCrop:491-498` reads only `state.market.contracts` with `status === 'open'`; signed specialty contracts live in `extendedSystems.signedSpecialtyContracts` (`src/farmbench/tools/registry/markets-specialty.ts#withSignedContracts:131-143`). Consumers: `contractSettlementMode` at `crop-completion-harvest.ts:953-966` and `crop-zone-commit.ts:540-549`.
- **Caller chain:** `sign_specialty_contract programmeId=malting_barley` → harvest → `contractFactor = CONTRACT_FALLBACK_FACTOR` (0.8) despite the signed contract.
- **Before/after:** the lot value and spot quote are 20% below the contracted band; the specialty settlement pays its own contract price, so the discount only hits NAV and any spot/feed sale of the same lot.
- **Ledger/NAV:** lower inventory/growing value until the specialty settlement; no double payment.
- **Severity:** Low.
- **Exact fix:** make `hasOpenContractForCrop` also read signed specialty contracts for the crop (or pass the specialty contract status into `contractSettlementMode`).
- **Negative regression:** sign a malting contract, harvest, assert the harvest report `contractSettlementMode` is `contract`, not `spot_fallback`.
- **Positive regression:** no contract → `spot_fallback` and 0.8 as today.
