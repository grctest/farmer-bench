# Findings and fixes — barley

Severity per shared contract: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance or valuation failure), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

All findings **source-verified** on 2026-12-29. No runtime probes were authorized.

## Resolved since prior audit

| Prior id | Status | Implementing symbol |
|---|---|---|
| prior F4 (part) — raw `TypeError` from `plant_field` with an existing stand | **Resolved** | `src/farmbench/tools/registry-work-order-planting.ts` returns coded `FIELD_OCCUPIED` / `REPLANT_REQUIRED` |
| prior F6 — 15 % severe moisture gate not enforced as a refusal | **Resolved** | `elevatorMoistureDisposition` + `assertLotSaleable` in `markets-tool-sell-spot.ts`, `logistics.ts`, `community.ts` → `ELEVATOR_REJECTED` |
| prior F2 (part) — host-group rotation pressure absent | **Partially resolved** | `ROTATION_PATHOGEN_HOST_GROUPS` adds `winter_wheat`/`barley` to `sorghum_small_grain`; `fieldDiseasePressureFromState` writes it to `field.cropQuality`. The DON settlement route remains open (see F2 below). |

## F1 — High — `settle_elevator` re-prices a storage-downgraded `feed` lot at the malting premium

- **Files / symbols:** `src/farmbench/tools/registry/logistics.ts` (`settle_elevator` handler, ~lines 1950–1995); `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents`, `#maltingContractClaimStatus`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`.
- **Caller chain:** `settle_elevator` → `effectiveGradeForLot` (returns `feed` after aging) → `settledLotPriceCents` (feed price) → malting block (recomputes `specsMet` from `lot.harvestReport.germinationPct`, not the aged `lot.germinationPct`; no `harvestedGrade === 'malting'` guard) → `maltingBarleySettlementCents` → `price + MALTING_PREMIUM_CENTS_PER_BU`.
- **Persisted before/after:** before: lot `grade: 'feed'` (aged), `germinationPct` decayed. after: same state but cash paid at `price + 150 c/bu` instead of feed price, ledger posts once.
- **Ledger / NAV effect:** overstates cash by up to 150 c/bu × quantity and NAV through the same amount.
- **Fix:** gate the malting block on `effectiveGrade === 'malting'` (or `lot.grade === 'malting'`) and compute the claim from `typeof lot.germinationPct === 'number' ? lot.germinationPct : report.germinationPct`; require `protein`/`moisture` from the persisted lot and `fusariumRejected !== true`; do not enter the malting branch for `lot.grade === 'feed'`.
- **Positive regression:** a malting lot that ages (germination <95 or `storage_sensitive` 120-day downgrade) settles at the feed price at `settle_elevator`; a fresh in-spec malting lot still gets +150 c/bu.
- **Negative regression:** drive `advanceStoredCropQuality` to downgrade a malting lot to `feed`, then `settle_elevator`; assert no malting premium and `receipt` malting line absent.

## F2 — High — cereal→barley Fusarium rotation pressure never reaches the DON settlement

- **Files / symbols:** `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (inoculum filter is same-crop only); `src/farmbench/engine/crop-completion-harvest.ts` (`diseasePressure = (stand.infectionPressure ?? 0) * wetnessShare`, `donRiskPct`); `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#fieldDiseasePressureFromState`.
- **Caller chain:** preceding `winter_wheat` in `field.fieldHistory` → `rotationPathogenPressure` (host group `sorghum_small_grain`) → written only to `field.cropQuality.diseasePressure` / `harvestQualityOverlay` record; the barley DON path reads `stand.infectionPressure` from `cropWeatherStress`, whose `inoculum` counts only `record.cropId === stand.cropId`.
- **Persisted before/after:** before: field history contains wheat. after: `donRiskPct`/`fusariumRejected` unchanged by the cereal predecessor; no malting refusal from rotation.
- **Ledger / NAV effect:** none directly; malting premium survives high-Fusarium rotation (under-priced risk).
- **Fix:** compute `inoculum` in `cropWeatherStress` from `rotationPathogenPressure(field.fieldHistory, stand.cropId)` or `diseaseIntervalInoculum({ history: field.fieldHistory, cropId: stand.cropId, currentYearIndex })`, matching the field-quality path.
- **Positive regression:** wheat predecessor + wet heading + no fungicide yields higher `donRiskPct` than bare/fallow predecessor, crosses 50, and `maltingBarleyQuality` rejects to `feed`.
- **Negative regression:** clean predecessor (no cereal) keeps `donRiskPct` below the reject threshold in the same weather.

## F3 — High — `field.proteinInputs` never cleared; pre-plant N never captured

- **Files / symbols:** `src/farmbench/engine/crop-operations.ts#applyFertilizerCompletion` (`proteinInputs` only when `field.cropStand?.cropId === 'barley'`); `src/farmbench/engine/crop-completion-harvest.ts#maltingBarleyHarvestSettlement`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (no clear on planting/harvest/rollover).
- **Caller chain:** `fertilise_field` before planting → `cropStand` undefined → `proteinInputs` not written. After planting, `fertilise_field` writes; after harvest the value remains on the field and is read by the next barley harvest even without a fresh N program; a non-barley crop in between does not clear it.
- **Persisted before/after:** before: pre-plant N field. after: `field.proteinInputs === undefined` → `maltingBarleyHarvestSettlement` returns `factor 0.7`, `grade: 'feed'`; a re-planted barley reads stale `proteinInputs` from a prior year.
- **Ledger / NAV effect:** misses the malting premium for a correctly-managed crop (or grants it without fresh N) depending on the path.
- **Fix:** write a pending seedbed N record keyed to the field when a N fertilizer completes and a barley stand is planned, or accumulate into `proteinInputs` when the field is fallow and then attach at `applyPlantCompletion`; clear `field.proteinInputs` in `applyPlantCompletion` (new crop) and `applyHarvestCompletion` after reading it.
- **Positive regression:** N applied before planting, then plant barley, harvest → protein computed from that N (not `feed` fallback); a following-year barley with no N gets the 0-N protein, not the prior year's.
- **Negative regression:** apply high N one year, harvest, then plant barley with zero N → protein must be ~8.62 %, not the stale prior value.

## F4 — Medium — Skipped barley harvest writes no unharvested carry-over marker

- **Files / symbols:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (only `pumpkin`, `dry_bean`); `#withUnharvestedCarryoverMarker`; `src/farmbench/engine/scheduler/carry-over.ts#writeCarryOverFieldMarker`; `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` (year boundary).
- **Caller chain:** day-365 Night → `writeCarryOverFieldMarker(field, 'barley', yearIndex)` → no-op for barley; `terminate_crop` clears the stand with no history row.
- **Persisted before/after:** before: mature barley stand. after: `cropStand` persists and blocks replant with `FIELD_OCCUPIED`; after `terminate_crop`, no `fieldHistory` row and no marker.
- **Ledger / NAV effect:** none; consequence memory lost.
- **Fix:** add a barley entry to `UNHARVESTED_HISTORY_MARKERS` (and its marker string) so the year-boundary writer records the no-yield row and `unharvestedCarryoverFitnessFactor` prices it.
- **Positive regression:** a barley stand left at day 365 writes a no-yield history row; a following barley/cereal receives the bounded carry factor <1.
- **Negative regression:** a harvested barley field writes a yielded row and the carry factor is exactly 1.

## F5 — Medium — Planting-window penalties do not match the catalog window

- **Files / symbols:** `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain` (optimal 91–115, late tier from 122), `#calibratedPlantingCropForCrop` (barley → `spring_grain`), `#PLANTING_SLOPES.barley` (optimalDay 105), `catalog/data/crops/barley.json` window Mar 20–Apr 25, optimal Mar 25–Apr 10.
- **Caller chain:** `applyPlantCompletion` uses the calibrated branch for any crop with a calibrated group, so the legacy barley slope is unused.
- **Persisted before/after:** early planting (Jan day 79–90) gets `plantingFitness` 1, and late planting from day 101–121 has no tier; only day ≥122 penalizes.
- **Ledger / NAV effect:** under-priced early/late risk.
- **Fix:** add a barley-specific calibrated entry (or a `spring_grain` early tier) matching the catalog window; start the late tier after the catalog optimal end (day 100) / window end (115) rather than 122.
- **Positive regression:** planting on day 85 or day 118 yields a factor <1; planting inside 91–115 yields 1.
- **Negative regression:** planting inside the catalog optimum computes no penalty.

## F6 — Medium — No proactive barley alerts for protein, Fusarium/DON, planting deadline, cold seedbed or harvest moisture

- **Files / symbols:** `src/farmbench/engine/observe-alerts.ts` (no barley protein/DON/planting/harvest moisture alerts); read surfaces `observe-views.ts` (`donRiskPct`, `drydown`), `tools/registry/observability.ts` (`projectedGrainProteinPct`, `get_crop_guide`).
- **Caller chain:** `buildObservation` → alerts list; none derived from `field.proteinInputs.proteinPct`, `stand.infectionPressure`, `finalPlantingDayForCrop('barley')`, `soil.temperatureC`, or wet-harvest risk.
- **Persisted before/after:** state is unchanged by absence of an alert.
- **Ledger / NAV effect:** agent can lose malting premium without a pre-emptive warning.
- **Fix:** add bounded alerts in `observe-alerts.ts`: protein projection outside `MALTING_PROTEIN_BAND_PCT`, `donRiskPct` near `MALTING_DON_REJECT_RISK_PCT`, `clock.day` approaching `finalPlantingDayForCrop('barley')`, soil temp below `PLANTING_SLOPES.barley.minSoilTempC`, and harvest moisture above `elevator_drying_gate_pct`/`elevator_severe_moisture_pct` for a mature stand, each with `enablingTool` (`fertilise_field`/`harvest_field`/`plant_field`/`manage_storage`).
- **Positive regression:** the alerts fire with a resolvable `enablingTool` before the irreversible point.
- **Negative regression:** an in-band, clean, on-time field emits none.

## F7 — Medium — Malting drying ceiling is 60 °C, catalog note says 43 °C

- **Files / symbols:** `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` (60), `#maxDryingAirTempCForCrop` (only `dry_bean` → 35), `#effectiveDryingAirTempC`; `catalog/data/grain-handling.json` barley `handling_notes`.
- **Caller chain:** `manage_storage set_drying_temp` / `dry_batch` → `effectiveDryingAirTempC` → `cropHeatDamageShare`.
- **Persisted before/after:** barley can be dried at 60 °C with only the generic heat-share; no malting-specific 43 °C limit or flag.
- **Ledger / NAV effect:** malting germination can be damaged without the catalog-mandated limit.
- **Fix:** add a `MALTING_BARLEY_DRYING_AIR_TEMP_C = 43` ceiling applied when the lot grade is `malting` (or crop is barley), and disclose it in `get_storage_status`.
- **Positive regression:** setting 60 °C on a malting lot is refused/capped at 43; a 60 °C batch on a feed lot is allowed.
- **Negative regression:** drying at ≤43 °C leaves germination unchanged.

## F8 — Low — Channel/receiving route notes

- `src/farmbench/catalog/data/markets/markets.json`: `coop_contract` does not include `barley`; `spot_elevator` and `food_hub` do. Malting buyers are reached via `spot_elevator`, `food_hub` and the `malting_barley` specialty contract; `feed_mill` exists only as a `haul_load` / `receiving.json` buyer key (`logistics.ts` line ~212).
- **Fix (documentation or catalog):** add `barley` to `coop_contract` if malting cooperative delivery is intended, or document the route on `get_crop_guide`.

## F9 — Low — Unexercised seams

- `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` has a `holdingDays` branch that no barley caller supplies (`lotQualityPricingInputs` does not pass `holdingDays`); `harvestQualityOverlay` writes `field.cropQuality.diseasePressure` which no settlement reads.
- **Fix:** wire `holdingDays` from lot storage age into `lotQualityPricingInputs` for barley (or remove the dead branch), and either feed `fieldDiseasePressureFromState` into the DON path (overlaps F2) or label it advisory-only.

## Known-good anti-laundering behaviour (not findings)

- Caller `grade`, price, `proteinPct`/`moisturePct`/`germinationPct` keys on malting claims are echoed in `ignoredArgs`.
- `settledLotPriceCents` resolves persisted DON/moisture/germination; a feed/DON lot is not paid malting at spot, food hub or specialty contract.
- Duplicate settlement is refused by `ALREADY_SETTLED` before any ledger write.
