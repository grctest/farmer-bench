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
