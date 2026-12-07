# Stage 11 - Storage (canola)

**Stage question:** Does canola store safely at 8-10%, rot faster when wet and warm (small-oilseed self-heating), spread damage after a moisture spread, and does the spoilage reach the sale price through Night settlement?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass (`manage_storage`, `store_crop`, `aerate`, `dry_batch`) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (Night shrink/grade passes run) | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass (bin-entry gate, risk readout) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | N/A (storage stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| `safeStorageMoisture` | `src/farmbench/engine/drying.ts:93` | source-verified | live |
| `estimateDrying` (dry-matter conserving) | `src/farmbench/engine/drying.ts:144` | source-verified | live |
| `planDryerBatch` | `src/farmbench/engine/drying.ts:713`; callers `tools/registry/storage.ts:898`, `infrastructure-assets.ts:2442` | source-verified | live |
| `aerationEquilibriumMoisturePct` | `src/farmbench/engine/drying.ts:809`; caller `:1752` | source-verified | live |
| `advanceStoredCropQuality` nightly writer | `src/farmbench/engine/crop-quality.ts`; caller `src/farmbench/engine/agronomy.ts:2139` | source-verified | live |
| `grainGradeAfterStorageDays` | `src/farmbench/engine/crop-quality.ts`; callers `:1487-1513`, `market-system.ts:232` | source-verified | live |
| `advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts:788` | source-verified | exported |
| `binMixingDecision` | `src/farmbench/engine/storage-logistics.ts:1158`; callers `:1265`, `tools/registry/storage.ts:2094` | source-verified | live |
| `binMixingSpoilageShare` | `src/farmbench/engine/storage-logistics.ts:1207`; caller `drying.ts:314` | source-verified | live |
| `siloHeatingRisk` oilseed gate | `src/farmbench/engine/storage-logistics.ts:1018-1046`; callers `drying.ts:1372`, `market-system.ts:553` | source-verified | live |
| Oilseed heating thresholds | `src/farmbench/engine/storage-logistics.ts:1010-1015` | source-verified | present |
| Heating prices a real one-night loss | `src/farmbench/engine/market-system.ts:553-580` | source-verified | live |
| `mycotoxinRiskIndex` | `src/farmbench/engine/drying.ts:918` | source-verified | live |
| Bin-entry safety gate | `src/farmbench/engine/drying.ts:1437` | source-verified | present |
| Storage-sensitive multiplier 1.25 | `src/farmbench/engine/drying.ts:293` | source-verified | present |

## End-to-end trace

`store_crop` -> bin mixing decision -> wet-holding clock -> Night `advanceStoredCropQuality` + `grainNightShrinkLoss` + silo heating -> `grainGradeAfterStorageDays` -> lot grade/moisture/quantity -> `settledLotPriceCents` at sale.

## Source-verified specifics

- `canola` is in `STORAGE_SENSITIVE_CROP_IDS` (`src/farmbench/catalog/crops.ts:252`), so it pays the storage-sensitive multiplier.
- The oilseed heating gate (>15% moisture, >15 C, >12 h) is stricter than the grain gate, so a damp canola lot self-heats sooner - the "small seed packs tightly" note in its handling profile is backed by a real accelerated path, not just text.
- Drying conserves dry matter.

## Gaps

- CAN-06 (Low): `siloHeatingRiskLots` (`storage-logistics.ts:1048`) has no production caller; the per-lot oilseed gate is still live via `siloHeatingRisk`.
