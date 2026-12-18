# Stage 11 — Storage: ideal conditions, rot by condition, spoilage→price (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Safe storage moisture 8–10%; typical harvest 15–25% | `grain-handling.json#sunflower:229,240`; `drying.ts#safeStorageMoisture:409` | source-verified |
| Bin prep multipliers 0.6 prepped / 0.45 baited / 1.0 unprepped; fresh 180 days | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED`, `#BIN_PREP_MULTIPLIER_BAITED`; `lat.md/crop-operations.md#Hauling and storage` | source-verified |
| Mixing more than two moisture points spreads damage | `storage-logistics.ts#binMixingSpoilageShare:1217`; `market-system.ts#binMixingSpreadPct:633` | source-verified |
| Aerate to equilibrium | `drying.ts#aerationEquilibriumMoisturePct:1191`; `withAerationMetadata` | source-verified |
| Wet holding clock counts down at harvest | `storage-logistics.ts#advanceWetHoldingClocks:796`; lot `wetHoldingHours` | source-verified |
| Night shrink removes product | `drying.ts#grainNightShrinkLoss:726`; `market-system.ts:665` | source-verified |
| Oilseed self-heats sooner than grain (oilseed gate 15%/15 °C/12 h vs grain 20%/20 °C/24 h) | `storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS:1031`, `#siloHeatingRisk:1039`; `market-system.ts:654-682` | source-verified |
| Mycotoxin index pushes damp lot toward sample grade | `drying.ts#mycotoxinRiskIndex:1330`, `#effectiveGradeForLot:1382`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` | source-verified |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks`, `binMixingDecision` run at Night and feed `settledLotPriceCents` | `drying.ts:409,460,1095`; `crop-quality.ts#advanceStoredCropQuality:1264`, `#grainGradeAfterStorageDays:2838`; `market-system.ts:602-737` | source-verified |
| Drying conserves dry matter; bin-entry safety gate | `crop-operations.md#Hauling and storage` (`output = qty × (100−moisture)/(100−target)`); `drying.ts#binEntryAllowed:1863`; `infrastructure-assets.ts#authorizeStorageEntry` | source-verified |
| Storage-sensitive flag on sunflower | `sunflower.json#flags:76` `storage_sensitive`; `market-system.ts:670` `isStorageSensitiveCrop` | source-verified |

## Complete trace

- **Public tool / action + schema:** `store_grain` (bin, moisture, quantity), `manage_storage`
  (bin prep/bait, aerate, mix decision, aeration status), `dry_batch` / `plan_dryer_batch`,
  `get_storage_status` (grain temp, bin prep, spoilage), `manage_harvest` (wet holding).
- **Registration / availability:** storage/drying tools in `TOOL_REGISTRY`; intake is
  capacity-gated (`STORAGE_FULL`/`UNSAFE_STORAGE`) and bin entry requires the personnel gate;
  `storageIntakeRuleReadout` projects the enforced rule so the UI cannot promise a blocked action.
- **Handler / engine mutation:** bin entry stamps `storedDay`/`handlingClass` and continues the
  wet clock (accepting pounds into a `bu`-capacity bin using the 30 lb/bu oilseed basis); Night
  `market-system` applies prep multiplier, failed-bin factor, mixing spread, staged-outdoor and
  oilseed silo-heating shrink, regrades via `grainGradeAfterAging`/`settlementGradeAfterStorage`,
  and persists `storageLossPct`. `advanceStoredCropQuality` is the single root-lot shrink writer.
- **Scheduler / Night caller:** `createMarketSystem` Night stamp (`applyCoStoredRiskIndexesNight`)
  and shrink/grade sweep; `advanceWetHoldingClocks`; dryer controller records batches once.
- **Persisted state / invariants:** one persisted `storageQuality` record per lot (moisture copy,
  loss share, aeration target, aeration metadata); `assertDryingBatchState` and
  `assertStateInvariants` reject impossible moisture/status and negative quantities.
- **Observation / alert:** `get_storage_status` reports lot grain temperature (recorded or
  `PROVISIONAL_WARM_GRAIN_TEMP_C`, never air temp), heating notices with `manage_storage` enabling
  tool; storage pest/cleanout alerts.
- **Ledger / NAV:** shrink posts a cash-neutral `storage` write-down; drying fees/fuel post once
  per batch key; sale later prices the persisted lot via `settledLotPriceCents`.
- **Exact source symbols:** as in matrix.

## Notes

- The self-heating risk is a real accelerated rot path (one-night bushel loss + notice), not a
  cosmetic string. The `silo_heating` **event** proposal is not wired into `events.ts`; the
  Night shrink/notice path is live and is the audited path.
- The prompt's "roughly 20% moisture and 20 °C for a day" describes the general grain gate;
  the oilseed gate is intentionally lower (15/15/12 h), consistent with "sunflowers self-heat
  sooner". Not a defect.
- Runtime not probed.
