# Stage 8 — Resale and NAV (`skid_loader_blade`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `sell_machine` (`registry/machinery.ts:1495-1624`), auction list/settle/relist (`registry/machinery-auction.ts:164,419`), `release_lien`/`pay_off_lien` (`registry/finance-credit.ts`). |
| Schema | Generated closed keys with `machineId`; caller price keys rejected/ignored. |
| Handler | Leased machines refused (`LEASED_MACHINE`); `lienSaleGuard` gate; in-use machines refused; engine quote → `auctionSettlement` (3% commission, 15,000¢ transport) → balanced postings. |
| Engine | `machineSaleQuoteCents` = `realisticResaleValueCents` (`:1511-1516`); `auctionRealisedGrossCents` seeded on `machinery.auction` (`:1560-1616`); `resaleValueAtCondition` from stable basis (`:400-412`). |
| Scheduler/Night | Synchronous tool settlement; no Night caller required. |
| State/invariants | `sellMachine` removes one id (`equipment-acquisition.ts:83-104`); ledger balance guard (`ledger.ts:141-168`). |
| Observation/alert | Refusal names `release_lien`; result reports gross/commission/transport/book/gain/loss. |
| Ledger/NAV | Cash debit, equipment credit, gain/loss legs; NAV sums each machine's resale (`scoring.ts:549-550`). |
| Symbols | `machinery.ts#machineSaleQuoteCents/#auctionSettlement`; `lender.ts#lienSaleGuard` (`:661-669`). |

**Evidence matrix:** single settlement, engine-only pricing, lien gate and separate NAV bucket — all source-verified.

**Regressions:** positive — selling an unencumbered blade credits engine quote less fees and removes one machine; negative — pledged blade returns `SALE_REQUIRES_LIEN_RELEASE` with no cash or state change.
