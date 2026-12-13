# Stage 9 — Harvest execution and "grading"

**Stage question:** With no combine and no quality grade, does termination/grazing deposit biomass and residue, does `harvestToInventory` refuse to mint a saleable lot for `cover_crop`, and does rejected termination roll back rather than grant the service credit?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | **Fail** | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `harvestToInventory` refuses `cover_crop` / null price | `src/farmbench/engine/harvest.ts#harvestToInventory` (~813-821, `UNSELLABLE_CROP`) | source-verified | confirmed |
| `harvest_field` refuses cover_mix | `src/farmbench/tools/registry-work-order-harvest.ts` (~313, `UNPRICED_CROP`) | source-verified | confirmed |
| Termination deposits residue | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (`residueKgHa + biomass × 0.6`) | source-verified | confirmed |
| Service credit posts once per field-year | `applyCoverTermination` (~1527-1558) guarded by `hasHistoryRecordForCropYear` | source-verified | confirmed (cropStand path) |
| Failed termination does not post credit | guard requires `isCoverMix` stand and `!coverCreditAlreadyPosted` | source-verified | confirmed |
| Zoned termination posts neither service credit nor soil N | `src/farmbench/engine/crop-zone-commit.ts` (`terminate_cover` case → `terminateZoneCover` only); scheduler skips whole-field completion for zoned D/E ops (`src/farmbench/engine/scheduler/index.ts` ~2600-2650) | source-verified | **defect (CM-04, High)** |
| Zoned N-credit lookup is keyed to planting year, not termination year | `src/farmbench/engine/crop-zones.ts#terminateZoneCover` (`yearIndex: zone.plantingYear`), read in `crop-operations.ts#zonedCoverTerminationNitrogenKgHa` (`entry.yearIndex === clock.yearIndex`) | source-verified | **defect (CM-04)** |
| Forage path mints a saleable hay lot | `src/farmbench/engine/forage.ts#FORAGE_CROPS.cover_mix` (line 95), `#baleForage` (inventory `productId: 'hay'`, `valueCents`), `src/farmbench/tools/registry/markets.ts` `sell_forage` | source-verified | **defect (CM-01, Critical)** |
| Hay has a sale price | `src/farmbench/catalog/data/products/feed.json` (`hay` 18¢/kg) | source-verified | confirmed |

## Full trace of the Critical defect

`plant_crop(cover_mix)` → `manage_forage{operation:'mow_forage', cropId:'cover_mix'}` → `beginForageCut` (`forage.ts` ~476; `forageSourceMatches` accepts a cover_mix stand) → `manage_forage{operation:'bale_forage'}` → `baleForage` (~908) → inventory lot `productId:'hay'` with `valueCents = quantityKg × valueCentsPerKg` (~1080-1146) → `sell_forage` (`markets.ts` ~688) → cash.

The `harvestToInventory` guard is bypassed because the forage baler builds its own inventory row instead of calling `harvestToInventory`. The same stand can thus earn the service credit *and* hay revenue.

## Gaps

- CM-01 (Critical): seal the forage path for `cover_crop`-class crops or refuse `sell_forage` on hay lots whose provenance crop is `cover_mix`.
- CM-04 (High): zoned termination has no service credit and loses the N credit across a year boundary.
- No runtime probe.
