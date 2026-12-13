# Stage 10: Interaction with the crop enterprise

Verdict: **Partial**, with finding **STONE-01** (stone load does not reach `potatoBlightQuality`).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Stone removal (whole field) | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` `stone_pick` branch (`crop-operations.ts:2030-2094`): one class removed, 0..3 bounded; young stand `yieldPotentialPerAcre × 0.97`; wet/frozen compaction; `STONE_PICK_POOR_CONDITION` notice. |
| Stone removal (zoned) | `src/farmbench/engine/scheduler/zone-commit.ts` `stone_pick` case (`zone-commit.ts:195-206`): only the final zone drops a class, idempotent via commit bits. |
| No double-apply | `src/farmbench/engine/scheduler/index.ts:2513-2523` skips whole-field completion when a zoned order's operation is zone-committable. |
| Below-ceiling refusal | `src/farmbench/tools/registry-work-orders.ts:516-529`: `stoneLoad <= stoneCeilingByCrop(cropId)` → `BELOW_STONE_CEILING`. |
| Harvest dockage | `src/farmbench/engine/crop-completion-harvest.ts:690-710`: `stoneBruiseDockagePct(stoneLoad) × stoneDockageSensitivityForCrop(cropId)`; applied to harvested quantity at `crop-completion-harvest.ts:1315`. |
| Harvester stone strike | `crop-completion-harvest.ts:269-315`: seeded damage roll, 8,500¢ × stone load repair, 1-6 condition loss through `withRecomputedResale`. |
| Rock ingestion | `rockIngestionOutcome({rockPresent: (field.stoneLoad ?? 0) > 0})` (`crop-completion-harvest.ts:864`). |
| Bruise overlay | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (`crop-quality.ts:840-854`): stone state from `stoneStatePct` or `field.stoneLoad × 4` (0..12). |
| Potato blight quality | `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` (`crop-quality.ts:106-109`): signature is `(pressure: number)`; it reads no stone state. |
| Soil-quality NAV | `src/farmbench/engine/scoring.ts:644-655`: stone load reduces the soil-quality sub-bucket. |
| Observation | `src/farmbench/engine/observe-views.ts:2867-2880` publishes before/after stone and bruise risk; `observe-alerts.ts:1433` raises a handling-risk alert for potato/pumpkin on stony ground. |
| Persisted state | `field.stoneLoad`, `field.compaction`, stand yield potential, harvest lot `bruisePct`. |
| Ledger / NAV | Harvest settlement lowers quantity by dockage; stone strike posts `repairs`/`cash`; scoring reads stone. |
| Evidence class | source-verified. |

## Assessment

The pass is consequential end to end: it lowers persisted stone load, the
lower load flows into harvest dockage, harvester damage probability, the bruise
overlay and the soil-quality NAV bucket, and the observation shows the
before/after risk so an agent can decide before committing. A pass below the
crop ceiling is refused rather than wasting a window. The zoned and whole-field
paths cannot double-pick because the scheduler skips the whole-field completion
for zone-committable operations.

## Gaps

- **STONE-01**: `potatoBlightQuality` consumes only blight pressure. Stone load
  is not an input, so the "potato bruising and stone-ingestion damage link"
  reaches dockage/grade but not the blight-quality curve. Confirmed against
  current source, not a stale claim.
- **STONE-02 caveat is stale**: `stoneLoad` undefined is normalised to 0
  (`registry-work-orders.ts:519`) and 0 is at or below every published ceiling,
  so the gate refuses rather than being skipped. The opening scenario always
  stamps a load (`src/farmbench/engine/scenario.ts:713-716`), so this is
  conservative, not a hole.
- Low: `harvest.ts` accepts `stoneStatePct` (`harvest.ts:120`, used at `:875`)
  but no production caller supplies it; the live path is
  `harvestQualityOverlay`'s own `field.stoneLoad` derivation.
