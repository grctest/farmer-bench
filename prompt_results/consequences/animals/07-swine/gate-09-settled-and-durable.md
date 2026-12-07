# Gate 9 — Settled and durable

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Head removal | `livestock-value.ts#removeHeadAndValue` before payout (`lat.md/livestock-systems.md:117`). **committed-artifact** |
| Lot provenance | `pork` / `piglet` lots via `livestockProductLotAmounts` (animal-enterprises.ts:159). **source-verified** |
| Processing fees | `cullSettlementCents` applies payout once (`lat.md/livestock-systems.md:109`); auction 200 bps + 150c/head. **committed-artifact** |
| Slot ledger | `processorSlotLedgerKey` / `withProcessorSlotBooking` (livestock-processing.ts:227) prevent double-booking. **source-verified** |
| Manure/compliance fines | `recordViolation` posts `INSPECTION_FINE_CENTS` (compliance.ts:816,906). **source-verified** |
| Cash / NAV | `postLedgerEntry`; `computeNav`/`forcedLiquidationNav`/`scoreFarmRun` not re-read → **not verified**. |
| Replay | once-keyed postings; not re-probed. |
| Evidence class | mixed as tabulated. |
