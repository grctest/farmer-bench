# Stage 1 — Identity and discovery of the enterprise result — flower budget

Verdict: **Partial**. The enterprise exists in current source, so the prompt's "no flower enterprise" premise is stale; the paper catalog indicator still does not produce a realised bunch bottom line. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Flower crops have bunch units/provenance | source-verified | `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json` | present |
| Repeat-cut enterprise defined | source-verified | `engine/flower-contract.ts#FLOWER_CROP_IDS`, grade ladder | present |
| Paper gross per acre still ceiling x price | source-verified | `catalog/economics.ts#grossRevenueCentsPerAcre:61-80`, `cropEconomicIndicators:167-200` | FBE-01/02 |
| Enterprise budget helper present but unwired | source-verified | `engine/flower-enterprise.ts#flowerEnterpriseBudget:72` | FBE-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | no exposed `flower_enterprise_budget` tool |
| Exact schema | n/a — helper not registered |
| Registration / availability | none found (grep of `flowerEnterpriseBudget` callers) |
| Handler | none |
| Engine mutation | helper computes from ledger/extendedSystems only when called |
| Scheduler/Night caller | none |
| Persisted state / invariants | ledger postings, `flowerCutLabour` postings |
| Observation / alert | none from helper |
| Ledger / NAV settlement | helper reads `crop_sales` credits |
| Exact source symbols | `cropEconomicIndicators`, `flowerEnterpriseBudget`, `FLOWER_CROP_IDS` |
| Evidence class | source-verified |

## Findings raised here
FBE-01 (High, audit-input drift, source-verified): prompt premise false — record as drift, not a code defect. FBE-02 (High): helper exists but unreachable.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate. Post-remediation context: FBE-05 — cooler counted once in `scoring.ts#computeNav`; floods via `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`. Current authoritative symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
