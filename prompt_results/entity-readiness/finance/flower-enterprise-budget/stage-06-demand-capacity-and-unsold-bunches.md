# Stage 6 — Demand capacity and unsold bunches — flower budget

Verdict: **Not supported**. No flower buyer-demand capacity gate or demand-headroom disclosure was found; the enterprise helper discloses only `enablingTools:['hold_flowers','sell_direct']`. Evidence: source-verified (grep-based negative).

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Cooler bunch capacity exists | source-verified | `flowerCoolerCapacityGate` | present (storage, not demand) |
| No demand headroom field | source-verified | `flower-enterprise.ts#FlowerEnterpriseObservation:24-31` | reproduces FBE-06 |
| No flower demand-gate helper | source-verified | grep of engine for flower demand | gap |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | florist sale tools |
| Exact schema | no buyer-capacity gate found for bunches |
| Registration / availability | markets channels |
| Handler | standard lot sale; no demand-cap rejection |
| Engine mutation | sale posts regardless of unsold-bunch capacity |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | lot quantities |
| Observation / alert | no demand headroom |
| Ledger / NAV settlement | sale posting; unsold bunches remain on hand |
| Exact source symbols | `flowerEnterpriseObservation`, `flowerCoolerCapacityGate` |
| Evidence class | source-verified |

## Findings raised here
FBE-06 (Medium, source-verified, open): add a state-derived flower demand-capacity gate and expose headroom before the agent cuts; route unsold/cull lots through `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR` or a documented fallback.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate. Post-remediation context: FBE-05 — cooler counted once in `scoring.ts#computeNav`; floods via `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`. Current authoritative symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
