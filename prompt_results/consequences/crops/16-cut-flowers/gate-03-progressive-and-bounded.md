# Gate 3 — Progressive and bounded

Per-cut GDD lag, water/N stress, nightly vase-life decay and grade downgrade must worsen under explicit clamps, integer bunches and safe rounding, with no arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Late `plant_field`, skipped irrigate/fertilize actions, warm `hold_flowers`, delayed `create_harvest_work_order`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` bounds planting; cut windows bound harvest. | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows` |
| Handler | `advanceFieldCrop` advances GDD and quality; night decay advances stored lots. | `src/farmbench/engine/crop-completion.ts#advanceFieldCrop`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Engine mutation | `flowerHarvestGrade` subtracts infection/hail/frost/water stress, four points per delayed day and heat loss; decay lowers vase life/turgor and raises damage. | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` |
| Scheduler/Night caller | Night uses `advanceStoredCropQuality` once per ordinal, guarded by `lastFlowerDecayOrdinal`. | `src/farmbench/engine/crop-quality.ts:1080` |
| Persisted state | `storageQuality.storageLossPct`, `lastFlowerDecayOrdinal`, `cutsThisYear`, `remainingVaseLifeDays`, `damagePct`. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/flower-quality.ts#FlowerQualityState` |
| Observation/alert | Grade, stem length, bloom count, vase life and turgor are published from persisted lot data. | `src/farmbench/tools/registry/observability.ts` |
| Recovery action | No free reset: `stockQuality`/re-cool cannot restore vase life; only a new in-window cut mints a fresh snapshot. | `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`, `src/farmbench/tools/registry/storage.ts#holdFlowers` |
| Buyer/disposal gate | Downgraded lots are refused or discounted at every outlet from the same persisted grade. | `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` |
| Ledger/NAV settlement | Storage shrink is a quantity/value adjustment; no new cash is minted on downgrade. | `src/farmbench/engine/crop-quality.ts:1145`, `src/farmbench/engine/scoring.ts#computeNav` |

Bounds are explicit: `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` clamps temperature penalty to `[0,3]`, humidity penalty to `[0,2]`, spoilage to `[1,2]`, turgor/damage to `[0,100]`, and forces `cull` at zero vase life or 75 % damage (`:189`). `src/farmbench/engine/crop-quality.ts:1131` caps per-downgrade `storageLossPct` at 0.05 and keeps the larger of old/new loss, so decay is monotone and never heals. Bunches are rounded to integers by `src/farmbench/engine/harvest.ts#harvestToInventory`.

**Partial — cut counter renews at the year boundary:** `src/farmbench/engine/crop-completion.ts#advanceFieldCrop:1665` calls `src/farmbench/engine/phenology.ts#flowerCutCycleForYear` with `yearIndex + 1` at day 365/night, which sets `cutsThisYear: 0` for a surviving stand. This is a documented annual renewal, not a healing of grade or failed-stand state, but a caller cannot rely on the counter across years; see F-CF-06.

**Partial — frost has no progressive damage state:** with no `FROST_CROP_HARDINESS_C.cut_flowers` key, repeated frost exposure has no clamp or accumulation to grade; see F-CF-05.

Verdict: Partially functional. Evidence class: source-verified.
