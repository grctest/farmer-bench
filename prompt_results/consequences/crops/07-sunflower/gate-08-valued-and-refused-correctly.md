# Gate 8 — Valued and refused correctly

All outlets must consume the same grade, moisture, damage and specialty truth in pounds; no caller label upgrades a sunflower lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_spot`, `settle_elevator`, `sell_direct`, specialty oil market tools; caller price keys are accepted then ignored. | `tools/registry/markets.ts#marketsToolEntries`, `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` |
| Registration/availability predicate | Market tools are domain/phase filtered; specialty tools require the programme seam. | `tools/registry.ts#availableToolsForState` |
| Handler | `settlementTicketForLot` derives grade from persisted state plus moisture/wet-holding fail-closed rules. | `engine/elevator.ts#settlementTicketForLot`, `engine/elevator.ts#buildSettlementTicket` |
| Engine mutation | `settledLotPriceCents` caps payable cash at the engine market quote; lot value is a cost basis only. | `engine/market-sale-paths.ts#settledLotPriceCents:273-311` |
| Scheduler/Night caller | Night grades and shrinks lots before any sale; no sale posts from Night itself. | `engine/market-system.ts:587-594` |
| Persisted state | `lot.grade`, `lot.moisturePct`, `lot.wetHoldingHours`, `harvestReport.contractSettlementMode`. | `engine/state/storage-state.ts` |
| Observation/alert | `CONTRACT_FALLBACK_APPLIED` reports 0.8x and an enabling contract tool. | `engine/observe.ts:458-473` |
| Recovery action | Drying/aeration lowers moisture and mycotoxin index before sale. | `engine/drying.ts#mycotoxinRiskIndex`, `#effectiveGradeForLot` |
| Buyer/disposal gate | `contractSaleMode('sunflower', false)` returns `spot_fallback` (not strict); IP spec failure uses `failedLotPriceCents`. | `engine/timing-curves.ts#contractSaleMode`, `engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | Integer net cents from `buildSettlementTicket`; grade discounts from the canonical table. | `engine/elevator.ts#buildSettlementTicket`, `engine/grade-discounts.ts#GRADE_DISCOUNTS` |

Caller-price refusal is source-verified: `settledLotPriceCents` never accepts a caller price in its input contract, and `buildSettlementTicket` computes `gross = qty × engine price` with integer-safe deductions. The sunflower price basis is pounds (`25¢/lb`), and `settlementTicketForLot` fails closed to `sample` for a wet bushel lot missing moisture. Relabeling, lot splitting or a fake oil label cannot clear `identityPreservedSettlementCents`'s `passedSpec` gate because that value is state-derived by `markets-specialty.ts`.

Verdict: Fully functional. Evidence class: source-verified.
