# Gate 08 — Valued and refused correctly (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 8 passes only when every florist, spot, direct, and donation outlet consumes the same persisted grade, vase life, and demand cap truth with no caller label lifting cull.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Florist, spot, direct, and donation outlets tested against the same lot | src/farmbench/tools/registry/diversification.ts (`settle_florist_demand`) |
| Registration/availability predicate | Outlets registered per channel; florist gated by demand cap | src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches |
| Handler | MISSING — grade-blind pricing seam: florist settlement uses market price rather than the persisted grade-discount path | src/farmbench/engine/flower-enterprise.ts#settleFloristDemand uses src/farmbench/engine/markets.ts#marketPriceForLot instead of src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents |
| Engine mutation | Grade cascade to cull must follow the lot everywhere | src/farmbench/engine/flower-quality.ts#flowerLotGrade; src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS |
| Scheduler/Night caller | No Night repricing; settlement-time valuation only | src/farmbench/engine/flower-enterprise.ts#settleFloristDemand |
| Persisted state | Persisted grade and vase life, not caller-supplied labels | src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality |
| Observation/alert | Budget and demand views show cap before sale | src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation |
| Recovery action | No relabel recovery; only re-cool or disposal changes the outcome | src/farmbench/tools/registry/storage.ts#holdFlowers |
| Buyer/disposal gate | Demand cap, cull exclusion, one settlement per crop, year, and day | src/farmbench/engine/flower-enterprise.ts#settleFloristDemand; src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES |
| Ledger/NAV settlement | One cash posting per settlement; no double sale | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Not functional

Evidence class: source-verified
