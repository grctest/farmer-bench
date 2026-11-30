# Gate 02 — Immediate and stateful

The first effect changes persisted implement, order, field, forage-lot, storage, feed, safety, or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Forage work orders bind implement, field, and crop scope at creation | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` |
| Registration/availability predicate | Out-of-scope crop and incompatible implement refused with reason | `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop` |
| Handler | Completion writes lot kg, grade, moisture, and pricing factor | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` |
| Engine mutation | Rain haircut and early premium applied to price factor at once | `src/farmbench/engine/harvest.ts#foragePriceFactor`, `src/farmbench/engine/harvest.ts#FORAGE_EARLY_PREMIUM` |
| Scheduler/Night caller | Night heating/combustion deducts bounded mass share immediately | `src/farmbench/engine/forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE` |
| Persisted state | Lot moisture/grade, storage occupancy, herd feed-cover days | `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG`, `src/farmbench/engine/forage.ts#forageCoverDays` |
| Observation/alert | Blocked-result notices persist on offending lots | `src/farmbench/engine/forage.ts#isForageBaleBlockedResult` |
| Recovery action | Testing stamps assay state with cost and turnaround | `src/farmbench/engine/forage.ts#testForageLot`, `src/farmbench/engine/forage.ts#FORAGE_TEST_COST_CENTS` |
| Buyer/disposal gate | Sale-block reason reads the same persisted lot truth | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` |
| Ledger/NAV settlement | Fuel, labour, testing, and repair post to ledger and cash | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional

Evidence class: source-verified
