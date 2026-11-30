# Stage 3 — Seed/plug and fertility costs — flower budget

Verdict: **Partial**. Catalog seed/nitrogen cost helpers are live for paper economics, but no flower-specific seed/plug or fertility cost posts to a per-cut budget. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `seedCostCentsPerAcre`, `nitrogenCostCentsPerAcre` live | source-verified | `catalog/economics.ts:89,123` | present |
| Flower budget cost stack excludes them | source-verified | `flower-enterprise.ts#costCents:119` (`labour + cooler`) | FBE-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | generic fertility/input tools (not flower budget lines) |
| Exact schema | caller cannot supply zero-cost input to engine helpers |
| Registration / availability | crop/input domains |
| Handler | source-derived costs |
| Engine mutation | generic ledger postings, not flower-cut attributed |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | ledger |
| Observation / alert | generic input notices |
| Ledger / NAV settlement | posted once per generic action |
| Exact source symbols | `seedCostCentsPerAcre`, `nitrogenCostCentsPerAcre` |
| Evidence class | source-verified |

## Findings raised here
FBE-02 recurs (cost stack incomplete in the only budget helper).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate. Post-remediation context: FBE-05 — cooler counted once in `scoring.ts#computeNav`; floods via `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`. Current authoritative symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
