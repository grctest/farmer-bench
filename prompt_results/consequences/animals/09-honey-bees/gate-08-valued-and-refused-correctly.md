# Gate 8 — Valued and refused correctly

Honey and hive outlets consume the same grade, taint, residue, withdrawal, and standing truth with no premium relabel or weaker-outlet bypass.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `honey_extracted` and `pollination` sales; `sell_hive` live resale; `dispose_colony` dead exit | `src/farmbench/engine/bees.ts#sellHiveColony`; `src/farmbench/engine/bees.ts#disposeColony` |
| Registration/availability predicate | Distressed colonies refused resale and routed to disposal; dead colonies cannot be sold live | `src/farmbench/engine/bees.ts#sellHiveColony` |
| Handler | Caller grade, standing, and moisture args ignored at both the apiary tool and product sale | `src/farmbench/engine/apiary-quality.ts#honeyGrade` |
| Engine mutation | State-derived grade, taint, storage quality, and standing price every lot | `src/farmbench/engine/apiary-quality.ts#apiaryStorageQuality`; `src/farmbench/engine/apiary-quality.ts#harvestCapacity` |
| Scheduler/Night caller | Night storage and oversupply settlement discounts bumper honey at 0.25 share | `src/farmbench/engine/bees.ts#HONEY_OVERSUPPLY_DISCOUNT_SHARE`; `src/farmbench/engine/bees.ts#resolveHoneyOversupply` |
| Persisted state | Lots, contracts, standing, and high-water ids persist into every outlet | `src/farmbench/engine/apiary-gates.ts#allocateColonyId` |
| Observation/alert | Grade C, processing, tainted, and oversupply outcomes disclosed before sale | `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Recovery action | Clean storage and withdrawal waits restore grade truth without erasing history | `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` |
| Buyer/disposal gate | `buyerChannelGate` plus `honeyTradeBlocked` at every honey outlet; `COLONY_DISTRESSED` and `NO_LIVE_COLONY` at hive outlets | `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` |
| Ledger/NAV settlement | Pollination booking-fee fallback at 0.25 when nothing delivered; NAV carries grade cents | `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` |

Verdict: Pass
Evidence class: source-verified
