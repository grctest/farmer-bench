# Stage 11 — Ledger, NAV and settlement (irrigation window)

Verdict: **Fully functional** [source-verified].

- Irrigation and water-ops post integer litres/cents once; denied orders post nothing; events and `usedMl` persist.
- Trace: `water-rights.ts#applyIrrigateCompletion`, `ledger.ts#postLedgerEntry`.
