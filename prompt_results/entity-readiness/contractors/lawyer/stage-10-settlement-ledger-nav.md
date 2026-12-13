# Stage 10 - Settlement, ledger and NAV

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| 30,000c debit exactly once | one balanced `postLedgerEntry` per accepted request | source-verified: `src/farmbench/engine/consultation.ts:452-475` |
| Cash reflects it at the same tick | `finance.cashCents = accountBalanceCents(ledger, 'cash')` | source-verified: `consultation.ts:466-473` |
| NAV reflects it | `computeNav` sums cash; `scoreFarmRun` = terminal - opening | source-verified: `src/farmbench/engine/scoring.ts:800-890,1320-1377` |
| No second path recharges | reply posts nothing; cancel posts a forfeiture only | source-verified: `consultation.ts:527-722,1424-1458` |
| Persistence across tick/year | request records are persisted and invariant-checked | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |
