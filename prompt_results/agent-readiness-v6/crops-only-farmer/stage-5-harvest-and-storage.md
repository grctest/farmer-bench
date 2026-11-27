# Stage 5 — Harvest and storage

**Question:** Do harvest → grade/moisture/dockage → store grain/dry → bins produce integer lots with provenance, capacity caps and Night quality changes without unit crashes?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `harvestToInventory` produces graded lots | `src/farmbench/engine/harvest.ts#harvestToInventory` line 547 | source-verified | Pass |
| Field moisture estimate and drying are live | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` line 30; `engine/drying.ts#estimateDrying` line 132 | source-verified | Pass |
| Nutrient export and residue are capped by soil pool | `engine/crop-completion.ts#residueKgHaForHarvest` line 487; v2 fix in `agent-readiness.md` | source-verified | Pass |
| Storage capacity and transfer are engine-owned | `engine/storage-logistics.ts#storageCapacityAvailable` line 371, `#transferGrainLot` line 515 | source-verified | Pass |
| Root storage unit mismatch fixed | `lat.md/agent-readiness.md` final pass: t→cwt root-storage mismatch closed | source-verified (doc + source helpers `rootQuantityCwt`/`rootQuantityFromCwt` lines 79,86) | Pass |
| Lot quantities are safe integers | `src/farmbench/core/money.ts#assertNonNegativeInteger` referenced by `remediation-state.md` | source-verified | Pass |
| Night quality changes exist | `engine/drying.ts#grainNightShrinkLoss` line 374; `storageDecayBu` line 426 | source-verified | Pass |

## Trace

- **Tools:** `harvest_field` (work order), `store_grain`, `manage_storage`, `store_root_crop`, `manage_harvest`, `dry_grain`, `aerate_grain`.
- **Handler:** harvest completion calls `applyCropWorkOrderCompletion` → `harvestToInventory` with grade, moisture and dockage from persisted field/lot state.
- **Engine mutation:** new inventory lot with integer quantity, product id, grade, moisture stamp, provenance; storage occupancy.
- **Night caller:** drying/shrink/spoilage passes in market/finance Night systems.
- **Observation:** `get_inventory` and `get_storage_status` show lot ids, moisture, grade, capacity headroom; `storageCapacityAvailable` drives rejection on overflow.
- **Ledger/NAV:** drying fuel/electricity and storage costs post to cash; graded lots valued by NAV and at sale.

## What works

Harvest and storage are fully wired with engine-owned grading and integer quantities. The historical root-crop unit crash and fractional-kg lot mint are closed in current source. Provenance is carried through the lot so a sale can trace back to the field.

## What is broken or missing

`processHarvestLot` (postharvest line) consumes its source lot; a crop-only agent using the wrong line can lose the original lot identity. The drying capacity constant `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500` (`drying.ts:55`) is provisional, so a large harvest may queue drying beyond the useful window. No runtime probe verified integer lots across a full season.

## Fix

Add a `lotProvenance` field to harvest results and a `dryingQueueDays` estimate to `get_storage_status`; label the provisional dryer capacity in the status response.

## Regression scenarios

- **Positive:** a harvest of 10,000 bu produces one integer-quantity lot with a grade and moisture stamp; storing it respects bin capacity.
- **Negative:** storing into a full bin returns `STORAGE_FULL` with `enablingTool: haul_load` and no lot mutation.
