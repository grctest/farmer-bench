# Stage 10 - Byproducts and pond aftermath

## Verdict

**Partial.** Harvest leaves a reusable pond and persists a bounded `residueLb` seam, and mortality disposal is charged. But the residue has no nutrient or disposal path and no reader at all (FP-31), no mass-balance invariant reconciles fish in/out, structure condition has no operational consequence (FP-24), and the pond's capital structure can be sold while the pond stays live (FP-23).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | No byproduct tool; `residueLb` is internal pond state | source-verified | partial |
| Reachable | Written at every harvest (`animal-enterprises.ts:1439-1442`) | source-verified | pass |
| Executed | `residueLb = round(surviving * 0.1)` | source-verified | pass |
| Effective | Nothing reads `residueLb`; no nutrient credit, no disposal cost, no next-cycle effect | source-verified | **fail** |
| Observable | Not in `fishPondStatus`, `PondObservation` or any tool | source-verified | fail |
| Settled / durable | Persisted and bounded only by `assertExpansionState` (finite, >= 0) (`invariants-extra.ts:251-253`) | source-verified | partial |
| Mass balance | No invariant reconciles stocked fingerlings + feed against harvested lb + mortalities + residue | source-verified | fail |
| Pond ID uniqueness | `assertExpansionState` rejects duplicate pond ids (`invariants-extra.ts:226-228`); inventory negatives are rejected by `assertNonNegative` | source-verified | pass |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | None for residue. Harvest is the writer. |
| Registration / availability | n/a |
| Handler | `harvestFishPond` (`animal-enterprises.ts:1436-1442`). |
| Engine mutation | Strips the cycle fields, keeps `residueLb`, keeps the pond and structure. |
| Scheduler / Night caller | `advanceAquacultureNight` only wears the structure; it never consumes residue. |
| Persisted state / invariants | `FishPondState.residueLb`; `POND_RESIDUE_LB_PER_FISH = 0.1`; invariant checks finite and non-negative. |
| Observation / alert | None. |
| Ledger / NAV | The pond structure stays in NAV at its condition-adjusted resale; residue has no value. Mortality disposal is posted. |
| Exact source symbols | `POND_RESIDUE_LB_PER_FISH`, `residueLb`, `applyStructureConditionWrite`, `pondStructureConditionCents`. |
| Evidence class | source-verified |

## Structure wear, repair and aftermath

- Each stocked Night wears the structure by `max(0, min(10, 2 + (100-health)/25 + shortage/50))` (`animal-enterprises.ts:991-1009`), i.e. at least 2 points/night, so a 120-night cycle reaches condition 0 by night ~50.
- Condition 0 has **no effect** on growth, survival, water or harvest; the pond keeps working. Condition only feeds NAV through `environmentalQualityBreakdown` (`scoring.ts:569-577`).
- `repairFishPond` restores condition at 400c/point (`animal-enterprises.ts:714-738`), while NAV restoration is `capitalCents/100` per point. This is FP-22 (below).
- After harvest the pond is immediately reusable: `stockFishPond` accepts it again (it only refuses if `fingerlings` is still set). The structure survives, which is the documented "safe exclusion" for the asset.

## Findings

- **FP-31 (Medium)** - `residueLb` is dead state and there is no mass-balance invariant. Fix: either add a residue/nutrient outlet (for example returning residue to the pond field's soil through the existing amendment path, once per harvest with a posted value) or delete the field; add an `assertAquacultureState` that reconciles fingerlings + feed against harvested pounds, mortality and residue within a tolerance and checks pond field linkage/uniqueness. Regression: positive - a harvest reconciles and a duplicated pond id or negative residue throws; negative - a pond-free farm is unchanged.
- **FP-22 (High)** - repair cost is flat per point while NAV restoration scales with pond capital. For a 40-acre pond (capital 16,000,000c): one Night of wear (>= 2 points) writes down >= 320,000c; a full 100-point repair costs 40,000c and restores the whole 16,000,000c holding NAV (8,000,000c on the forced basis). A single tool call therefore mints hundreds of times its cost in score. Fix: price repair from the structure's full-condition basis (`POND_REPAIR_CENTS_PER_POINT` should be a share of capital, e.g. `structureResaleValueAtCondition/100` per point) and add an invariant that `repairCost <= NAV restored`. Regression: positive - repairing N points costs approximately the NAV it restores; negative - repair at full condition is refused with a registered code and no NAV change.
- **FP-24 (Medium)** - condition has no operational effect: at condition 0 the pond still grows and survives; after harvest `conditionPct` reads 100 again from the default. Fix: make low condition raise mortality/oxygen failure (or refuse stocking) and expose the persisted structure condition directly instead of a default. Regression: positive - a 0-condition pond loses survival until repaired; negative - a repaired pond returns to baseline.
- **FP-23 (High)** - `sell_structure` can sell the pond structure while the pond remains.

## Proposed regressions

- Positive: harvest writes residue, the residue is either consumed by a named nutrient path or absent, and the mass ledger reconciles.
- Negative: two ponds with the same id fail the invariant; a pond with no structure still fails a linkage invariant (currently it passes).
