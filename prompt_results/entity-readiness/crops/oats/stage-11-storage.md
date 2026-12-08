# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price (oats)

**Stage question:** Do Night storage processes remove oats bushels under wet/warm conditions, using the 32 lb/bu profile and a real high-airflow/mould driver, and does spoilage reduce the sale price?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `manage_storage`, `dry_batch`, aeration/bait tools registered. |
| Reachable | ✔ | source-verified | Requires a bin and a harvested lot. |
| Executed | ✔ | source-verified | Night functions run from `runTick`. |
| Effective | ✔ | source-verified | Shrink/spoilage/mycotoxin change lot quantity/grade. |
| Observable & recoverable | ◐ | source-verified | Risk readouts exist; high-airflow not a gate. |
| Settled & durable | ✔ | source-verified | Lot state persists; grade feeds price. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`manage_storage` / `dry_batch` / aeration → `storage.ts` registry → `drying.ts#estimateDrying` / `planDryerBatch` → Night: `advanceStoredCropQuality` (`crop-quality.ts:1218`), `grainNightShrinkLoss` (`drying.ts:388`), `advanceWetHoldingClocks` (`storage-logistics.ts:788`), `siloHeatingRiskLots` (`storage-logistics.ts:1048`), `mycotoxinRiskIndex` (`drying.ts:918`) → lot grade via `grainGradeAfterStorageDays` → `settledLotPriceCents`.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Safe storage 12–13% | `grain-handling.json` oats `safe_storage_moisture_pct` | source-verified | Present |
| Safe-moisture check | `src/farmbench/engine/drying.ts:93` `safeStorageMoisture` | source-verified | Present |
| Drying estimate | `src/farmbench/engine/drying.ts:144` `estimateDrying` | source-verified | Present |
| Dryer batch | `src/farmbench/engine/drying.ts:713` `planDryerBatch` | source-verified | Present |
| Aeration equilibrium | `src/farmbench/engine/drying.ts:809` `aerationEquilibriumMoisturePct` | source-verified | Present |
| Night shrink | `src/farmbench/engine/drying.ts:388` `grainNightShrinkLoss` | source-verified | Present |
| Wet holding clocks | `src/farmbench/engine/storage-logistics.ts:788` `advanceWetHoldingClocks` | source-verified | Present |
| Silo heating | `src/farmbench/engine/storage-logistics.ts:1018` `siloHeatingRisk` | source-verified | Present |
| Bin mixing spoilage | `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | source-verified | Present |
| Mycotoxin index | `src/farmbench/engine/drying.ts:918` `mycotoxinRiskIndex` | source-verified | Present |
| Storage grade decay | `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | source-verified | Present |
| Bin prep multipliers | `src/farmbench/engine/storage-logistics.ts:333-345` (fresh 180d, 0.6/0.45/1.0) | source-verified | Present |

## Source-verified specifics

- The oats profile's safe max 13% and test weight 32 produce a mould coefficient of `0.02 × (15/13) × (50/32)` ≈ 0.036, roughly 1.8× corn's baseline (`drying.ts#mycotoxinCoefficientForProfile`). The low test weight is thus a real driver, not only documentation.
- `grainGradeAfterStorageDays` treats `storage_sensitive` lots as aging 1.5× faster; oats carries the `storage_sensitive` flag (`oats.json`), so it degrades faster.
- Bin prep freshness/multipliers match the prompt's 180-day / 0.6 / 0.45 / 1.0 description.

## Gaps

- **O-04 (corrected):** the oats `handling_notes` say hull protection is limited and mould risk is high when warm (`grain-handling.json:91`; the "high airflow required" note belongs to `winter_wheat` at `:69`). Aeration is a generic player action with no oats-specific required-hours gate; the mould coefficient is the only oats-specific consequence. **Low.**
- Drying dry-matter conservation and heat-damage-only-above-temperature are implemented in `estimateDrying`/`dryGrainLot`, but no oats-specific runtime check was performed.
