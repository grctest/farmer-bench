# 06 — Harvest settlement

## Scope

Does the water-stress yield factor flow into actual harvested bushels and revenue at settlement?

## What works (whole-field path)

- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (via `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`) settles:
  `biologicalYieldPerAcre = biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)`
  → `harvestedYieldPerAcre = harvestedYield(biologicalYieldPerAcre, …)` → `harvestToInventory` → a bushel lot with a `harvestReport`.
- `stand.cumulativeQuality` is the geometric product of season mean daily channel means (`phenology.ts#seasonQualityIndex`), including `waterQuality`.
- Runtime (seed 1, **unzoned** F-001, corn_early planted day 105, dry):
  - stand matured day 203; harvest work order completed the same day;
  - lot `L-WO-002`, `productId: "corn_early"`, `31 bu`, `valueCents: 13,082`, `grade: "high moisture"`;
  - `harvestReport`: `yieldPotentialPerAcre: 54.30`, `biologicalYieldPerAcre: 18.15`, `harvestedYieldPerAcre: 16.28`, `cumulativeDailyQuality: 0.334`, and `qualityHistory[*].waterQuality` = 0 on dry days.
  - The water channel therefore reaches the harvested bushels: 18.15 = 54.30 × 0.334.
- The harvest is a real work order: the dispatcher returned `OK` after the combine was unlaid and configured with the corn header (the first attempt in morning returned `PRECONDITION_FAILED`, then the work order completed on the next tick).

## What is broken or missing

1. **On the default zoned field no water-stress factor reaches settlement.** The zoned stand's quality integral has `waterQuality = 1` (see 03), so `cumulativeQuality` has no drought component and the harvest bushels are the same as a well-watered crop at the same site. Settlement is live, but the water signal is not in it.
2. **The harvest lot is not observable in the response.** `harvest_field` returns `OK` for the work order, not the lot: immediately after the call the inventory still has no harvest lot (`harvest_lot: null`); the lot appears later after the work order completes. An agent must re-read inventory / `manage_harvest status` to see the settlement.
3. **The cash path is gated behind drying.** The seed-1 dry-run lot settled at 32.5% moisture (`severeMoistureGatePct: 22`); `sell_spot` returned `ELEVATOR_REJECTED` with `enablingTool: "manage_storage", action: "dry_batch", targetMoisturePct: 15` on every attempt (days 203–305). Without running a dry batch through `manage_storage`, the harvest never converts to revenue. That is not drought-specific, but it is on the rainfed profit loop (this probe did not run the drying step, so the lot stayed in inventory).
4. **No lot is created on a stand that dies before harvest** (seed-1 corn planted day 120 on F-001 died of `frost` at day 247; `harvestedYield` never runs). This is expected, but it means the seed-1 zoned corn attempt has no settlement at all.

## Runtime comparison

| Arm (seed 1, F-001, corn_early, day 105) | stand channel state | harvest |
|---|---|---|
| unzoned, rainfed (dry) | `waterQuality` → 0 in dry spells; `cumQ` 0.334 | lot 31 bu, 16.28 bu/ac, 13,082c |
| unzoned, synthetic control (soil reset to FC each morning) | `waterQuality` 0.804 at flowering, ~0.96 otherwise; `cumQ` ~0.68 | matured day 220, harvest blocked by precondition in probe (not re-run to settlement) |
| zoned (default), rainfed | `waterQuality` = 1 all season | corn planted day 120 died of frost day 247 (no lot) |

## Fix

- For zoned crops, settle off the zone stands (the per-zone harvest path already exists via `applyZoneDECommit`/harvest) **and** give the zone stand the ET-deficit `waterQuality` from 03.
- Return a `harvestSummary` preview / lot id in the `harvest_field` result, or have `get_field_status` / `manage_harvest status` expose the pending lots so the agent sees the settlement without polling inventory.
- Document the moisture gate + `manage_storage` dry-batch path in the `harvest_field`/`sell_spot` descriptions (or surface the drying estimate in `get_field_harvest_outlook`, which currently shows predicted moisture but not the severe gate).

## Evidence classes

`source-verified` (`crop-completion-harvest.ts`, `crop-completion.ts#applyCropWorkOrderCompletion`, `yield.ts#biologicalYield`/`harvestedYield`), `runtime-probed` (seed-1 zoned + unzoned harvest traces).

