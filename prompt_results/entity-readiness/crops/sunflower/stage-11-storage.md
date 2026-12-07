# Stage 11 - Storage (sunflower)

**Stage question:** Does sunflower store safely at 8-10%, rot faster when wet and warm (oilseed self-heating), spread damage after a moisture spread, and does the resulting spoilage reach the sale price through Night settlement?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass (`manage_storage`, `store_crop`, `aerate`, `dry_batch`) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (Night shrink/grade passes run) | source-verified |
| Effective | Pass (loss, grade, mycotoxin change) | source-verified |
| Observable & recoverable | Pass (bin-entry gate, risk readout) | source-verified |
| Settled & durable | Pass (shrink ledger balances; lot value updated) | source-verified |
| Repeatable & economical | N/A (storage stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| `safeStorageMoisture` | `src/farmbench/engine/drying.ts:93` | source-verified | live |
| `estimateDrying` (dry-matter conserving) | `src/farmbench/engine/drying.ts:144` | source-verified | live |
| `planDryerBatch` | `src/farmbench/engine/drying.ts:713`; callers `tools/registry/storage.ts:898`, `infrastructure-assets.ts:2442`, `automation-effects.ts:467` | source-verified | live |
| `aerationEquilibriumMoisturePct` | `src/farmbench/engine/drying.ts:809`; caller `:1752`, `observability.ts:258` | source-verified | live |
| `advanceStoredCropQuality` nightly shrink writer | `src/farmbench/engine/crop-quality.ts`; caller `src/farmbench/engine/agronomy.ts:2139` | source-verified | live |
| `grainGradeAfterStorageDays` | `src/farmbench/engine/crop-quality.ts`; callers `crop-quality.ts:1487-1513`, `market-system.ts:232` | source-verified | live |
| `advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts:788` | source-verified | exported |
| `binMixingDecision` | `src/farmbench/engine/storage-logistics.ts:1158`; callers `:1265`, `tools/registry/storage.ts:2094` | source-verified | live |
| `binMixingSpoilageShare` | `src/farmbench/engine/storage-logistics.ts:1207`; caller `drying.ts:314` | source-verified | live |
| `siloHeatingRisk` oilseed gate | `src/farmbench/engine/storage-logistics.ts:1018-1046`; callers `drying.ts:1372`, `market-system.ts:553` | source-verified | live |
| Oilseed heating thresholds (>15% moisture, >15 C, >12 h) | `src/farmbench/engine/storage-logistics.ts:1010-1015` | source-verified | present |
| Heating prices a real one-night loss | `src/farmbench/engine/market-system.ts:553-580` | source-verified | live |
| `grainNightShrinkLoss` | `src/farmbench/engine/drying.ts:388`; caller `market-system.ts` Night | source-verified | live |
| `binSpoilageLossBu` | `src/farmbench/engine/storage-logistics.ts` | source-verified | live |
| `mycotoxinRiskIndex` | `src/farmbench/engine/drying.ts:918` | source-verified | live |
| Bin-entry safety gate | `src/farmbench/engine/drying.ts:1437` (`binEntryAllowed`) | source-verified | present |
| Prep/bait multipliers (0.6/0.45/1.0) | `src/farmbench/engine/drying.ts` (`prepMultiplier` consumers) | source-verified | live |
| Storage-sensitive spoilage multiplier | `src/farmbench/engine/drying.ts:293` (`STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` 1.25) | source-verified | present |

## End-to-end trace

`store_crop` -> bin mixing decision (spread, handling class) -> wet-holding clock at harvest (`drying.ts:1265-1301`) -> Night `advanceStoredCropQuality` + `grainNightShrinkLoss` + silo heating -> `grainGradeAfterStorageDays` -> lot grade/moisture/quantity -> `settledLotPriceCents` at sale.

## Source-verified specifics

- `sunflower` is in `STORAGE_SENSITIVE_CROP_IDS` (`src/farmbench/catalog/crops.ts:259`), so it pays the 1.25x spoilage multiplier.
- The oilseed heating gate is stricter than the grain gate, so a damp sunflower lot self-heats sooner than a grain lot at the same moisture/temperature.
- Drying removes water while conserving dry matter, so a dried lot is not double-penalised.

## Gaps

- SUF-10 (Low): `siloHeatingRiskLots` (`storage-logistics.ts:1048`) is exported but has no production caller; the per-lot oilseed gate is still live through `siloHeatingRisk` in `market-system.ts:553`.
