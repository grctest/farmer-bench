# Gate 8 — Valued and refused correctly

Every specialty/direct outlet must consume the same grade, holding and contract truth; no caller label may upgrade a bruised or chilled lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `processor`, `food_hub`, `direct_csa` and fallback sales all read the persisted lot | `engine/market-sale-paths.ts#settledLotPriceCents` |
| Registration/availability predicate | Unsigned pumpkin is sale-strict: `contractSaleMode` returns `no_contract` without an open buyer | `engine/timing-curves.ts#contractSaleMode`, `engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` |
| Handler | Refusal object carries crop and lot id; zero-price lots post no cash | `engine/market-sale-paths.ts#contractSaleRefusal`, `engine/market-sale-paths.ts#unsellableCropRefusal` |
| Engine mutation | Grade-adjusted pricing applies `GRADE_DISCOUNTS` identically per outlet; caller price ignored | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/grade-discounts.ts#GRADE_DISCOUNTS` |
| Scheduler/Night caller | Night decay precedes every sale read, so no outlet sees a stale grade | `engine/market-system.ts` |
| Persisted state | Lot `grade`, `storageLossPct`, `programmeId` and contract status are the single truth | `engine/state/storage-state.ts` |
| Observation/alert | Refusal reason and fallback factor are disclosed before the ledger moves | `engine/observe.ts#buildObservation` |
| Recovery action | None at sale time — only prior reconditioning changes the truth | `engine/postharvest.ts#postharvestProduceGrade` |
| Buyer/disposal gate | `fresh_pumpkin` premium (1¢/lb) needs cool log, hand-labour record and grade certificate; failures fall to spot | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | `buildSettlementTicket` balances the ticket once; refusals post nothing | `engine/elevator.ts#buildSettlementTicket`, `engine/ledger.ts#postLedgerEntry` |

Pumpkin has the hardest gate in this audit set: without a signed open buyer the sale is refused outright (`no_contract`), not merely discounted — while the harvest report still records the priced 0.8x `spot_fallback` factor (`timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`). Bruised, immature, chilled or over-held lots earn less everywhere: `postharvestProduceGrade` steps A→B→C on persisted loss and every outlet consumes the same grade.

Verdict: Fully functional. Evidence class: source-verified.
