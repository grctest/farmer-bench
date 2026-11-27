# Stage 8 — Resale and NAV (`skid_loader_forks`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `sell_machine` (`registry/machinery.ts:1495-1624`), auction tools (`registry/machinery-auction.ts:164,419`), lien tools (`registry/finance-credit.ts`). |
| Schema | Generated closed keys with `machineId`; caller price keys ignored/rejected. |
| Handler | Leased kit refused; `lienSaleGuard` gate; in-use refused; engine quote less 3% commission and 15,000¢ transport; balanced postings. |
| Engine | `machineSaleQuoteCents` → `realisticResaleValueCents` (`machinery.ts:1511-1516,477-492`); seeded `auctionRealisedGrossCents` (`:1560-1616`). |
| Scheduler/Night | Synchronous tool settlement. |
| State/invariants | One id removed (`equipment-acquisition.ts:83-104`); ledger balance guard (`ledger.ts:141-168`). |
| Observation/alert | Lien refusal names `release_lien`; result reports gross/commission/transport/book/gain/loss. |
| Ledger/NAV | Cash/equipment/gain-loss legs; NAV sums each machine separately (`scoring.ts:549-550`). |
| Symbols | `machinery.ts#machineSaleQuoteCents/#auctionSettlement`; `lender.ts#lienSaleGuard` (`:661-669`). |

**Evidence matrix:** single settlement, engine-only pricing, lien gate and separate NAV bucket — all source-verified.

**Regressions:** positive — unencumbered forks sale credits engine quote less fees and removes one machine; negative — pledged forks → `SALE_REQUIRES_LIEN_RELEASE` with no cash/state change.
