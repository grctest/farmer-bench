# Stage 11 — Ledger, NAV and settlement (river surface right)

Verdict: **Fully functional** [source-verified].

- Irrigation, winterisation and water-ops actions route through the dispatcher; completion charges integer litres and cents once, updates `usedMl`, soil water and the event list; a denied order posts no cash; right purchase posts through the balanced ledger.
- Trace: `water-rights.ts#applyIrrigateCompletion`, `water-operations.ts`, `ledger.ts#postLedgerEntry`.
