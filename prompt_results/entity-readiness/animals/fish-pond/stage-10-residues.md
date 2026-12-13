# Stage 10 - Byproducts and pond aftermath

## Verdict

**Partially functional.** The pond structure survives harvest as a reusable NAV asset and the invariants bound pond state, but the harvested nutrient residue is persisted and never consumed (FP-10); there is no nutrient credit or disposal cost for it.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Aftermath state | At harvest the pond keeps its structure/capital basis, clears grow-out fields, and writes `residueLb = round(surviving * 0.1)` | `harvestFishPond`, `POND_RESIDUE_LB_PER_FISH` | source-verified |
| Safe exclusion | The code comment states the pond structure keeps its capital resale basis because it is reusable; no sludge disposal is posted | `harvestFishPond` | source-verified |
| **Residue gap** | No reader or writer consumes `residueLb` beyond the invariant bound: no soil nutrient credit, no compost/render action, no cash cost | `residueLb` (only `invariants-extra.ts`), `animal-enterprises.ts` | source-verified (FP-10) |
| Mass balance | Inputs: fingerlings + prepaid feed. Outputs: harvested lb (survivors x 1.5 x growth), Night deaths (integer, 5c each disposal), retained residue (0.1 lb/survivor). The residue is the only unaccounted-to-economics term. | `advanceAquacultureNight`, `harvestFishPond` | source-verified |
| Invariants | Max 20 ponds, unique pond ids, per-acre fingerling cap, finite 0-100 health/survival, growth 0-120, non-negative residue; structures must be unique and backed by NAV assets | `src/farmbench/engine/state/invariants-extra.ts#assertExtendedSystems` | source-verified |
| Reuse | After harvest the pond can be restocked; capital remains a structure with condition and resale value | `stockFishPond`, `buildFishPond` | source-verified |

## Trace

The pond is a durable capital asset, not a consumed input: harvest clears the fish but not the pond, and the structure's condition (worn each stocked Night, repairable) is what NAV prices. The residue seam is deliberately bounded and monotone, but it is bookkeeping only - a pond with 1,000 harvested fish records 100 lb of residue that no system ever values or removes. That is an explicit safe exclusion for the pond asset but an incomplete byproduct path for the residue.

## Findings

- **FP-10 (Low)** - `residueLb` has no consumer; no nutrient credit or disposal path.
