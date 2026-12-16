# Stage 11 — Ledger, NAV and settlement (water right)

Verdict: **Fully functional** [source-verified].

- Purchase, irrigation, winterisation and water-ops post through the balanced ledger once; denied orders post no cash; `usedMl`, soil water and events update at completion.
- Trace: `water-rights.ts#applyIrrigateCompletion`, `ledger.ts#postLedgerEntry`.
