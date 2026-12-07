# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price (barley)

**Stage question:** Do Night storage processes remove barley bushels under wet/warm conditions using the 48 lb/bu profile, and does spoilage/DON remove the malting premium through the sale price?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Storage/dry/aeration tools registered. |
| Reachable | ✔ | source-verified | Bin + harvested lot. |
| Executed | ✔ | source-verified | Night functions run from `runTick`. |
| Effective | ✔ | source-verified | Shrink/spoilage/DON change lot and price. |
| Observable & recoverable | ◐ | source-verified | Risk readouts exist; malting temperature control not gated. |
| Settled & durable | ✔ | source-verified | Lot state persists. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`manage_storage`/`dry_batch`/aeration → `storage.ts` registry → `drying.ts#estimateDrying`/`planDryerBatch` → Night `advanceStoredCropQuality` (`crop-quality.ts:1218`), `grainNightShrinkLoss` (`drying.ts:388`), `advanceWetHoldingClocks` (`storage-logistics.ts:788`), `siloHeatingRiskLots` (`:1048`), `mycotoxinRiskIndex` (`drying.ts:918`) → `grainGradeAfterStorageDays` → `settledLotPriceCents`.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Safe storage 12–13% | `grain-handling.json` barley profile | source-verified | Present |
| Safe-moisture check | `src/farmbench/engine/drying.ts:93` | source-verified | Present |
| Drying estimate | `src/farmbench/engine/drying.ts:144` | source-verified | Present |
| Night shrink | `src/farmbench/engine/drying.ts:388` | source-verified | Present |
| Wet holding clocks | `src/farmbench/engine/storage-logistics.ts:788` | source-verified | Present |
| Silo heating | `src/farmbench/engine/storage-logistics.ts:1018` | source-verified | Present |
| Mycotoxin/DON | `src/farmbench/engine/drying.ts:918` + `crop-quality.ts#donAdjustedMycotoxinRisk` | source-verified | Present |
| Storage grade decay | `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | source-verified | Present |
| Bin prep constants | `src/farmbench/engine/storage-logistics.ts:333-345` | source-verified | Present |

## Source-verified specifics

- The barley profile's 48 lb/bu and 13% safe max give a mould coefficient of `0.02 × (15/13) × (50/48)` ≈ 0.024, modestly above corn.
- `storage_sensitive` is set on barley, so `grainGradeAfterStorageDays` ages it 1.5× faster.
- Fusarium/DON risk stamped at harvest persists on the lot (`donRiskPct`) and floors the storage index (`donAdjustedMycotoxinRisk`), so a cool dry bin cannot hide head-blight risk.

## Gaps

- The handling note "malting barley requires strict temperature control; max drying-air 43 C" is advisory; `MAX_DRYING_AIR_TEMP_C` is a global 60 C (`drying.ts:1467`), not a malting-specific 43 C cap. This is a **Medium** gap: malting barley can be dried hotter than the documented limit without a distinct refusal.
- No runtime proof that a badly stored barley lot loses the premium; source chain is present (B-01 already removes it earlier).
