# Verification — `grain_bin_hopper` / `grain_bin` / `silo` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Bin 1000 bu / cond 70 / 800000¢; grain_bin + silo distinct, due 160/210 | `scenario.ts#STRUCTURES:83-132`, `OPENING_INFRASTRUCTURE:141-147`; `storage-state.ts#StructureState` | source-verified | PASS |
| 180-day prep, 0.6/0.45/1.0 | `storage-logistics.ts#BIN_PREP_FRESH_DAYS:251`, `#binPrepSpoilageMultiplier:276`; `market-system.ts:386` | source-verified | PASS |
| Wet clocks / shrink / mixing / capacity | `storage-logistics.ts:405,557,776,371`; `drying.ts:302`; `market-system.ts:302` | source-verified | PASS |
| Failed-structure .25 step | `infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP:691`, `#failedStorageSpoilageFactor:700`; `market-system.ts:388` | source-verified | PASS |
| Heating risk + sample-grade threshold + entry gates | `storage-logistics.ts#siloHeatingRisk:603`; `drying.ts#mycotoxinRiskIndex:751`, `#binEntryAllowed:1000`; `bin-entry.ts:175` | source-verified | PASS (GB-02 notice) |
| Grade decay from stored days | `crop-quality.ts#advanceStoredCropQuality:1005`, `#grainGradeAfterStorageDays:1863`; `market-system.ts:129` | source-verified | PASS |
| Storm / flood | `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070`; `registry/infrastructure.ts:802` | source-verified | PASS |
| Storage + repair tools exposed | `registry/storage.ts#storageToolEntries:1502`; `machinery-repair.ts#repairToolEntries:41`; `registry.ts:94,168` | source-verified | PASS (GB-01 alias) |
| Condition-driven resale + auction | `machinery.ts:400,477,1560` | source-verified | PASS (GB-03 basis) |
| Invariants / ledger / scoring / observation | `tick.ts:80,103`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified | PASS |

## Evidence classes
- **source-verified** — current `src/` during this audit.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no storage profitability claim; no runtime second-year prep/failure memory measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **Bin-entry/mycotoxin gates live** — `drying.ts:1000,751`, `bin-entry.ts:175`, `market-channels.ts`.
2. **Bin-prep and failed-structure multipliers live at Night** — `market-system.ts:386,388`.
3. **`repairStructureToolEntries` present** — `machinery-repair.ts:561` (only doc-alias nuance remains).
4. **Grain bin and silo distinct structure states with due-day inspections** — `scenario.ts:141-147`.

## Stale claims removed from active findings
"Dormant binEntryAllowed/mycotoxinRiskIndex" and "dormant prep/failed multipliers" resolved; "absent repairStructureToolEntries" resolved.
