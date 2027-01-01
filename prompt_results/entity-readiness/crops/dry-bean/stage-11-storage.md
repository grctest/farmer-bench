# Stage 11 — Storage: ideal conditions, rot by condition, spoilage→price

## Scope

Verify the 15 % safe-storage moisture, 35 °C drying-air ceiling, bin prep/bait multipliers,
co-storage mixing, heating risk, wet-holding clock, spoilage shrink, storage grade aging
and aeration, and that spoilage reaches the sale price.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Safe storage 15 %, dry at ≤35 °C | source-verified | `grain-handling.json` (`safe_storage_moisture_pct` 15; handling notes "below 35 C") |
| 35 °C dry-bean air ceiling enforced from state | source-verified | `drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `#maxDryingAirTempCForCrop`, `#effectiveDryingAirTempC`, `#setDryingAirTempC`, `#cropHeatDamageShare`; `storage-logistics.ts#clampDryBeanHeatRecovery` |
| Drying conserves dry matter, batch capped | source-verified | `drying.ts#planDryerBatch`, `#MAX_DRYER_BUSHELS_PER_CALL`, `#dryGrainLot` |
| Bin prep multipliers | source-verified | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED`, `#BIN_PREP_MULTIPLIER_BAITED`; `binPrepSpoilageMultiplier` |
| Co-storage mixing | source-verified | `storage-logistics.ts#binMixingSpoilageShare`; called from `drying.ts#grainNightShrinkLoss` (line 729) |
| Silo heating risk | source-verified | `storage-logistics.ts#siloHeatingRisk`; `drying.ts#siloHeatingLossBu` |
| Wet-holding clock runs every tick | source-verified | `storage-logistics.ts#advanceWetHoldingClocks`; called in `market-system.ts:548` |
| Mycotoxin index | source-verified | `drying.ts#mycotoxinRiskIndex`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `#effectiveGradeForLot` |
| Night shrink gated on `unit === 'bu'` or oilseed | **source-verified gap** | `market-system.ts` (`grainLot = lot.unit === 'bu'`; `oilseedLot = isOilseedWeightLot(lot)`; early `return lot`) |
| `isOilseedWeightLot` requires `handling_class === 'oilseed'` | **source-verified gap** | `crop-quality.ts#isOilseedWeightLot` → `#oilseedLbPerBushel` filters `handling_class === 'oilseed'`; dry_bean is `grain` |
| Storage grade aging requires `lot.unit === 'bu'` | **source-verified gap** | `market-system.ts#ageStoredGrainGradesNight` |
| `advanceStoredCropQuality` requires `storability` | **source-verified gap** | `crop-quality.ts#advanceStoredCropQuality`; only potato/sugar beet/barley stamp `storability` at harvest |
| `storage_sensitive` flag read by grading/storage | source-verified (but unreachable for dry bean) | `crop-quality.ts:1598/1646`, `market-system.ts:271/691` (`isStorageSensitiveCrop`) |
| Storage capacity gate at intake | source-verified | `tools/registry/storage.ts#storageCapacityAvailable`; `storage-logistics.ts#storageCapacityAvailable` |

## Trace

- **Exposed / Reachable** — `manage_storage` (`prep`, `aerate`, `dry_batch`,
  `set_drying_temp`), `get_storage_status`. Storage intake is capacity-gated at the bin.
- **Executed** — `dryGrainLot` rewrites moisture and resets the aging clock; the Night
  pass calls `advanceWetHoldingClocks` and (in `market-system.ts`) `grainNightShrinkLoss`.
- **Effective — NOT for dry bean** — dry-bean lots are minted in `lb` under
  `handling_class: "grain"`. Because `isOilseedWeightLot` only accepts `oilseed`, and
  `grainLot` requires `bu`, `market-system.ts` returns the lot unchanged before
  `grainNightShrinkLoss`, `siloHeatingRisk`/`siloHeatingLossBu`,
  `binMixingSpoilageShare`, and `ageStoredGrainGradesNight` ever run. The
  `storage_sensitive` branch is therefore dead for dry bean, and a wet/hot stored
  dry-bean lot never loses bushels or regrades at Night.
- **Observable** — `grainStorageRiskReadout` still reports `mycotoxinRiskIndex`,
  `siloHeatingRisk` and `nextDaySpoilagePct` (and the 35 °C ceiling), so the agent is
  told a lot is heating while no loss is charged.
- **Settlement** — the sale price still reads persisted moisture/grade, so a wet lot is
  docked/refused at the dock gate, but storage spoilage does not reach it.
- **Aeration** — `aerateGrainLot` resolves state weather and charges a fan rate; it will
  move moisture for dry-bean lots (via `aerate`), but the downstream Night shrink is
  the part that is skipped.

## Verdict

**Not effective for dry beans** (source-verified): the storage-consequence loop is
bypassed by the lb/grain handling-class mismatch (F-01, Critical). The drying branch
(35 °C ceiling) and the wet-holding clock are wired and observable. No runtime probe.

## Post-implementation addendum (2027-01-01)

F-01 is fixed: `isGrainWeightLot` / `grainWeightLbPerBushel` (60 lb/bu for dry bean) now
route dry-bean `lb` lots through the Night shrink, heating, mixing and grade-aging
pipeline, and `ageStoredGrainGradesNight` ages them on the storage-days ladder.
Verdict: **Fully functional**. Evidence: `DB-01` and `DB-14` in
`tests/unit/entity-readiness/crops-dry-bean.test.ts`.
