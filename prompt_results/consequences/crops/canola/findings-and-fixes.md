# Findings and fixes — canola

Severity per the shared consequence contract (Critical / High / Medium / Low). Every finding below is **source-verified** in current `src/farmbench/**`; none is runtime-probed. No source, test, catalog or config was modified by this audit. Local finding ids use the `C` prefix so they cannot be confused with the prior audit's `F` ids.

## Resolved since prior audit

The prior canola report is **historical** and was re-checked against current source only.

| Prior finding | Status now | Implementing or missing symbol |
|---|---|---|
| Prior-F1 (High) unharvested canola writes no carry-over marker | **Still open** → re-filed as C2 (Medium) below | `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-694` still lists only `pumpkin` and `dry_bean`; `#unharvestedCarryoverFitnessFactor:745` returns 1 for canola. |
| Prior-F2 (Medium) no canola-specific legume-credit regression guard | **Resolved for the +2% rotation quality credit; still open for the N credit** | Implemented by `src/farmbench/engine/crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS:632-633` and `#rotationQualityCreditEligibleSuccessor:636-640`, with the committed regression `tests/unit/entity-readiness/crops-canola.test.ts` CAN-01 (:77-100) asserting canola after soybean/alfalfa/cover_mix equals canola after corn. No equivalent canola N-credit regression exists. |
| Prior-F3 (Low) pollination boost has no dedicated shortfall alert | **Still open** → re-filed as C5 (Low) below | No canola pollination alert in `src/farmbench/engine/observe-alerts.ts`; only the `get_field_status` readout at `src/farmbench/tools/registry/observability.ts:765-830`. |

## C1 (High) — Canola has no pest/disease profile, so the disease consequence and spray window are absent

- **Where:** `src/farmbench/engine/pests.ts#PEST_PROFILES:339-...` (no `canola` row); consumer `#profileForCropState` (:595-610) returns undefined for canola.
- **Caller chain:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` → `src/farmbench/engine/crop-zones.ts#cropWeatherStress:1848` → `profileForCropState(stand.cropId, ...)` → `diseaseProfile === undefined` → `infectionPressure = 0` (`crop-zones.ts:1931-1946`). `src/farmbench/engine/pests.ts#cropSprayWindowAlert` also has no canola window (`CROP_SPRAY_WINDOWS` names dry bean, barley, potato only).
- **Persisted before/after:** before, a canola stand with high leaf-wetness hours has `infectionPressure` absent; after any number of humid days it still has `infectionPressure` absent. No field, lot or ledger mutation occurs.
- **Ledger/NAV effect:** none. A skipped spray is free; a booked spray charges product and application but cannot reduce a canola disease pressure.
- **Evidence class:** source-verified.
- **Severity:** High — a required failure class (pests/disease under a skipped labelled spray) has zero consequence for the crop.
- **Exact fix:** add a `canola` row to `PEST_PROFILES` with a provisional (`estimate`/`low`) disease guild and a `CROP_SPRAY_WINDOWS` entry keyed to canola's predicted flowering day, mirroring the existing dry-bean/barley window shape. If canola disease is deliberately out of scope, encode that explicitly in the catalog (an out-of-scope marker) instead of leaving the profile lookup silently undefined.
- **Positive regression:** seed a flowering canola stand with 20 mm rain and 30 °C, no fungicide for 10 days; call `get_field_status` and assert `infectionPressure > 0` and the harvested lot's `settledValueFactor < 1` after `harvest_field`. Negative: the same stand with a label-compliant `spray_field` inside the window asserts `infectionPressure < 0.3` and no grade cap.

## C2 (Medium) — Unharvested canola carries no year-boundary marker

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-694`; `#hasUnharvestedHistoryMarker:706-719`; `#unharvestedHistoryMarkers:720-731`; `#unharvestedCarryoverFitnessFactor:745-772`; consumers `src/farmbench/engine/scheduler/carry-over.ts#carryOverFieldMarkers:30-62` and `src/farmbench/engine/observe-alerts.ts:1182`.
- **Caller chain:** plant canola (`withPlantingHistoryQuality` writes a history row with no yield) → never harvest → `terminate_crop` clears only `cropStand` (`src/farmbench/engine/crop-completion.ts:1778-1788`) → next season `applyPlantCompletion` calls `unharvestedCarryoverFitnessFactor(history,'canola',year)`, which loops only over pumpkin/dry_bean keys and returns 1.
- **Persisted before/after:** before, `fieldHistory` holds `{cropId:'canola', yearIndex, yieldPerAcre: undefined}`; after rollover, `unharvestedHistoryMarkers` is `[]` and the next canola planting fitness has no 6% haircut. Rotation interval pressure still applies through `rotationAcceptance` and `rotationPathogenPressure`.
- **Ledger/NAV effect:** none directly; a higher planting fitness raises yield potential and NAV of the next stand.
- **Evidence class:** source-verified.
- **Severity:** Medium (down from the prior High): the standing crop itself blocks the field and ordinary rotation pressure still prices a tight canola rotation; the missing piece is the dedicated carry-over haircut.
- **Exact fix:** add `canola: 'unharvested_canola'` to `UNHARVESTED_HISTORY_MARKERS` (and, if canola shares a pathogen host group, add it consistently to `ROTATION_PATHOGEN_HOST_GROUPS`), or publish an explicit design note that only pumpkin/dry bean carry this marker. Keep `carryOverFieldMarkers` and `observe-alerts` derived from the same table.
- **Positive regression:** plant canola, advance past day 365 without harvesting, `terminate_crop`, plant canola again; assert the second planting fitness is 0.94 or the published penalty and the carry-over alert names `unharvested_canola`. Negative: harvest canola and roll over; assert fitness is exactly 1.

## C3 (Medium) — The oilseed silo-heating gate cannot fire at canola-unsafe moisture

- **Where:** `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS:1031-1035` (`moisturePctAbove: 15`, `temperatureCAbove: 15`, `holdingHoursAbove: 12`) and `#siloHeatingRisk:1039-1062`; caller `src/farmbench/engine/market-system.ts:654-700`.
- **Caller chain:** Night market system → `siloHeatingRisk(lot.moisturePct, grainTemperatureC, wetHoldingHours, handlingClass === 'oilseed')` → `market-system.ts:675-699` posts the heating loss and `SILO_HEATING` notice only when the predicate is true. Canola's catalog profile sets `safe_storage_moisture_pct.max = 10` and `elevator_severe_moisture_pct = 13` (`src/farmbench/catalog/data/grain-handling.json` canola row; `grain-handling.ts` schema).
- **Persisted before/after:** a canola lot stored at 12% moisture, 25 °C, 24 h has `wetHoldingHours = 24`, `wetHoldingLimitHours = 24`, is still stored, and receives wet-bin shrink but **no** heating notice or heating loss. At 15.1% it does. The 10–15% band is already above the safe maximum and above the severe elevator gate.
- **Ledger/NAV effect:** wet-bin spoilage posts to `storage`/`inventory` (`market-system.ts#postMarketRealizedLoss:756-768`); the missing heating post would be `heating`/`inventory`. Mycotoxin index is also zero below 14% (`drying.ts#mycotoxinRiskIndex:1355`).
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** derive the oilseed heating gate from the lot's handling profile rather than a flat 15%, for example `moisturePctAbove = min(SILO_HEATING_OILSEED_THRESHOLDS.moisturePctAbove, safe_storage_moisture_pct.max + 1)` (canola → 11), and keep temperature/holding thresholds as the published oilseed band. Add an invariant/test that no storage-sensitive crop's heating gate exceeds its `elevator_severe_moisture_pct`.
- **Positive regression:** store a 12% canola lot in a warm bin for 24 h; assert `get_storage_status` reports `siloHeatingRisk: true`, a `SILO_HEATING` notice exists, and the `heating` ledger post is positive. Negative: a 9% canola lot under the same conditions asserts `siloHeatingRisk: false` and no heating post.

## C4 (Medium) — The catalog `pollination_effect` flag is not the authority for the live factor

- **Where:** `src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY:594-600` and `#pollinationSensitivityForEffect:608-615` (documented advisory only) versus `#CROP_POLLINATION:618-639` (hardcodes `canola: [0.5, 0.5]`) and `#pollinationSensitivity:647-649`, used by `#pollinationFactor:688-713`.
- **Caller chain:** `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` → `bees.ts#pollinationFactor` → `CROP_POLLINATION[canola]`. The catalog `pollination_effect: "fs25_boosted"` is read only by the advisory `pollinationSensitivityForEffect` (`src/farmbench/tools/registry/observability.ts:1800-1804`) and by tests. The comment at `bees.ts:588-593` claims a catalog flag change moves the engine factor through a cross-reference test; no `src` caller does that.
- **Persisted before/after:** changing `canola.json` `pollination_effect` from `fs25_boosted` to `light` changes the guide's advisory number but leaves `pollinationFactor` and the persisted `qualityHistory.pollinationFactor` unchanged.
- **Ledger/NAV effect:** none directly; the realized yield and lot value would not move with the catalog flag.
- **Evidence class:** source-verified.
- **Severity:** Medium (catalog/engine authority drift; the fs25_boosted response itself is live).
- **Exact fix:** in the live path, resolve the sensitivity from the catalog crop's `pollination_effect` via `pollinationSensitivityForEffect` and fall back to `CROP_POLLINATION` only when the flag is absent; or remove the claim from the comment and declare `CROP_POLLINATION` the authority with a catalog cross-check that the two agree.
- **Positive regression:** set `canola.pollination_effect = 'light'` in a fixture; assert `pollinationFactor` range moves to [0.9625, 1.0375]. Negative: with `fs25_boosted` the range stays [0.925, 1.075].

## C5 (Low) — No pushed pollination opportunity/shortfall alert at flowering

- **Where:** `src/farmbench/engine/observe-alerts.ts` has no pollination alert; the only surfaced data is the `get_field_status` block at `src/farmbench/tools/registry/observability.ts:765-830` (`pollination.shortfallPct`, `requiredHivesPerAcre`, `enablingTool:'manage_bees'`).
- **Caller chain:** `get_field_status` handler → `pollinationSensitivity(stand.cropId)` → `requiredHivesPerAcre` → readout. Alerts are built separately and never read that block.
- **Persisted before/after:** no state mutation; the omission is purely an observation gap between flowering start and loss.
- **Ledger/NAV effect:** none directly; a missed hive booking lowers yield.
- **Evidence class:** source-verified.
- **Severity:** Low.
- **Exact fix:** when `stand.stage === 'flowering'` and `hivesEffective < hivesRequired` for a pollinated crop, emit an alert `crop:pollination:<field>` with the shortfall, the flowering-window deadline, and `enablingTool: 'manage_bees'` (reusing `noticeEnablingTool`).
- **Positive regression:** flowering canola with zero hives asserts the alert exists with `manage_bees`. Negative: flowering canola with 0.5 hives/ac asserts no shortfall alert.

## C6 (Low) — The no-catalog canola market fallback is 1,800¢/bu, not the catalog 1,050¢

- **Where:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES.canola:380-384` (`basePriceCents: 1_800`); live runs override it from the catalog in `src/farmbench/engine/scenario.ts#marketBasePrices:643-651` and `markets.ts#createMarketState:484-524`.
- **Caller chain:** `createMarketState()` without catalog prices (tool fallbacks `state.market ?? createMarketState()`, tests, validity fixtures) reads 1,800; `buildStartingState` always passes the catalog map, so a scored run reads 1,050.
- **Persisted before/after:** a state created without catalog prices persists `pricesCents.canola = 1800` and `basePricesCents.canola = 1800`; with the catalog it persists 1,050.
- **Ledger/NAV effect:** only in no-catalog fixtures; a sale there could clear a canola lot at 1,800 instead of 1,050.
- **Evidence class:** source-verified.
- **Severity:** Low (not reachable from a scored opening).
- **Exact fix:** set `DEFAULT_PRICE_PROFILES.canola.basePriceCents` to the catalog 1,050 (or derive fallback profiles from the catalog and drop the literal), so a fallback market cannot quote a different canola price than the opening.
- **Positive regression:** `createMarketState()` with no catalog asserts `pricesCents.canola === 1050`. Negative: `buildStartingState(catalog)` still asserts 1,050 with catalog provenance.

## No finding (verified negative claims)

- **Legume N credit and +2% successor bonus do not apply to canola.** `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC:174-179` has no canola key; `#legumeNCreditForCrop:1532-1534` returns 0. `src/farmbench/engine/crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS:632-633` contains canola, and `#refinedRotationQualityFactor:667-672` grants the 1.02 predecessor credit only when `rotationQualityCreditEligibleSuccessor(cropId)`. Banked legume credit occurs on the legume's own harvest (`src/farmbench/engine/crop-completion-harvest.ts:837-860` keys on `crop.id === 'soybean'`), never on the canola lot. Evidence: source-verified.
- **The 5.5 lb/ac seed rate and 0.65 stand are not replaced by row-crop defaults.** `canola.json:33-43`; `seed-populations.ts:71` (110,000 seeds/lb), `:116-120` band, `:229-265` conversion; `crop-completion.ts:1022-1026` and `:1045-1050`.
