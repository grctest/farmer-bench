# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified.
- Reachable paid recovery: `src/farmbench/engine/machinery.ts#repairMachine`, `#machineMaintenanceCostCents` (service priced at max(quote, NAV uplift) so it cannot mint NAV), `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`.
- Bounded gain: `#repairValueGainCents`/`#repairNetNavCents` price the condition gain; `#withRecomputedResale` keeps a residual loss versus a never-neglected machine.
- Once-only: `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`, `#postOnceKeyedLedgerEntry`.
- Downtime is real: shop jobs hold the machine out of service until `readyTick`; parts lead times consume calendar days.
- Replacement is priced from state, not a caller label (`#machineSaleQuoteCents`, `#auctionSettlement`, `src/farmbench/engine/lender.ts#lienSaleGuard`).
