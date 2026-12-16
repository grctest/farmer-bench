# Stage 11 — Ledger, NAV and settlement (frost chain)

Verdict: **Fully functional** [source-verified].

- Frost protection, winterisation and burst repair charge integer cents once; denied irrigation posts no cash; `advanceWaterOpsNight` resolves due arms against actual temperature; `clearBurstFromField` prevents a second repair charge.
- Trace: `water-rights.ts#applyWinteriseCompletion`, `water-operations.ts#advanceWaterOpsNight`, `ledger.ts#postLedgerEntry`.
