# Gate 9 — Settled and durable

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Head removal | `livestock-value.ts#removeHeadAndValue` before any payout (`lat.md/livestock-systems.md:117`). **committed-artifact** |
| Lot provenance | `meat-chicken` lot via `livestockProductLotAmounts` (animal-enterprises.ts:159) using weight→lb integer quantity and catalog price. **source-verified** |
| Processing fees | auction commission 200 bps + 150c/head yardage; `cullSettlementCents` applies payout once (`lat.md/livestock-systems.md:109`). **committed-artifact** |
| Slot ledger | `processorSlotLedgerKey` prevents double-booking (livestock-processing.ts:227+). **source-verified** |
| Cash / receivables | `postLedgerEntry`; `processorPickupFromSale` books a scheduled receivable (:488). **source-verified** |
| NAV / scoring | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` not re-read. **Not verified** |
| Replay | slot ledger + once-keyed postings; not re-probed. |
| Evidence class | mixed as tabulated. |
