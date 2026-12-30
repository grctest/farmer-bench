# Stage 9 — Interaction with storage and the enterprise it serves

**Verdict for this stage: partially functional (source-verified).** The
structure-repair consumer and spoilage link are real; the contractor fallback is
missing (F-03).

## Requirement

The loader's output is fixed-asset resilience: `construct` restores structures
that protect stored grain. `repair_structure` must be a real consumer of a
loader-bound construction job; structure repair restores condition and resale;
a failed bin/silo raises spoilage by 0.25; `storageCapacityAvailable` and
`hire_contractor` give the downstream read and a fallback.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Construct changes structure condition | pass | source-verified | `infrastructure-assets.ts#applyStructureConstruction` | +10, resale recomputed, `constructReady` true |
| `repair_structure` consumes loader job | pass | source-verified | `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` | requires a completed construct order as the last construct; machine present, delivered, serviceable, capable of `construct` |
| Repair restores condition/resale | pass | source-verified | same; `#applyStructureConditionWrite` | condition + gain (≤25), resale from stable full-condition basis |
| Failed bin/silo spoilage +0.25 | pass | source-verified | `src/farmbench/engine/infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP`, `#failedStorageSpoilageFactor` | used in Night shrink (`market-system.ts`) and `crop-quality.ts`; capped at 2× |
| Storage capacity read | pass | source-verified | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | consumed by harvest/storage/forage paths |
| Failed structure clears on repair | pass | source-verified | `infrastructure-assets.ts#clearLinkedStorageFailure` | only when condition ≥ 100 |
| Contractor fallback for construct | **missing** | source-verified | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_FOR_OPERATION`, `#CONTRACTOR_SERVICE_IDS`; `tools/registry/machinery/hire-contractor.ts#hire_contractor` | no construct/construction service; only harvest, spray, haul, till, plant, tiling, baling, trucking |

## End-to-end trace

- Loader `construct` work order completes and applies +10 condition to the
  target structure; `constructReady` marks the structure "loader-repaired".
- `repair_structure` then pays cash to restore additional condition up to 25
  points per call, on the same full-condition basis that NAV uses, and clears
  the storage-failure link when the structure returns to 100.
- A failed `grain_bin`/`silo` asset causes Night storage shrink to multiply by
  1.25 for the affected structure; the harvest/storage paths already read
  `storageCapacityAvailable` to bound inflow. So the economic consequence of not
  repairing is higher spoilage and lower fixed-asset NAV.
- **No fallback**: `hire_contractor` cannot perform construct work, so an
  agent without a loader (or with a broken one) has no paid alternative to
  restore a structure; the only path is to buy/repair a loader. This is
  recorded as F-03 (Medium).
- **Policy limit**: one construct job per structure per crop year plus the
  25-point repair cap means a structure at/below the 20% failure threshold
  requires multi-year recovery (F-05).

