# Gate 4 — Propagating

Colony failures reach nearby colonies, pollination crops, neighbor beekeepers, buyers, spray work orders, and shared labor through real coupling.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Colony placement, bloom moves, spray orders, and pollination contracts | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` |
| Registration/availability predicate | Split and delivery readiness gated on queen, population, health, withdrawal, syrup, season | `src/farmbench/engine/apiary-gates.ts#splitGate` |
| Handler | Bloom-spray breach derived from applied `spray_field` orders in the contract window, not caller labels | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` |
| Engine mutation | Drift exposure lowers health and taints honey; weak colonies cut pollination benefit | `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`; `src/farmbench/engine/bees.ts#pollinationFactor` |
| Scheduler/Night caller | Night honey, forage, smoke, and storage settlement couples colonies to fields and weather | `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`; `src/farmbench/engine/apiary-quality.ts#geographyForageFactor` |
| Persisted state | Siting, forage, bloom, taint, contracts, and beekeeper-fallout state persist | `src/farmbench/engine/apiary-quality.ts#assessHiveSiting`; `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` |
| Observation/alert | MISSING — no apiary fire or syrup/treatment spill writer reaches colonies, lots, or liability | `src/farmbench/engine/bees.ts#createApiarySystem` reads `wildfire_smoke` only; see finding BE-03 |
| Recovery action | Reposition, clean storage, treat, and requeen limit spread at bounded paid cost | `src/farmbench/engine/bees.ts#hiveMoveStress` |
| Buyer/disposal gate | Tainted and grade C honey refused or discounted at every buyer through the same gate | `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` |
| Ledger/NAV settlement | Pollination fees, honey revenue, and treatment costs post once; booking-fee fallback at 0.25 | `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` |

Verdict: Partial — crop/buyer/neighbor paths live; fire/spill propagation is MISSING
Evidence class: source-verified
