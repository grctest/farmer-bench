# Stage 7: Profit

Reconciling a fixed-seed 365-day crop rotation through seed, fertilizer, fuel, drying, freight, insurance/FSA, receivables, inventory and NAV.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | N/A | `get_profit_levers`, scoring. |
| Reachable | N/A | |
| Executed | Not re-probed | No dispatcher probe authorized. |
| Effective | Not verifiable | No fixed-seed crops-only margin. |
| Observable | Partial | `engine/scoring.ts#scoreFarmRun` includes crop inventory and liabilities. |
| Settled | Partial | Ledger postings per stage; no reconciled fixed-seed sum produced. |
| Repeatable | Not verifiable | Second rotation not measured. |

## Trace

- Public tool/action: `get_profit_levers`; sale/ledger tools.
- Registration/availability: N/A.
- Handler: N/A.
- Engine mutation: ledger and scoring.
- Scheduler/Night caller: Night settlement (`lat.md/finance.md#Night settlement`).
- Persisted state/invariants: cash, receivables, inventory, loans.
- Observation/alert: profit levers.
- Ledger/NAV: `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`.
- Source symbol: `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Evidence class: historical/committed-artifact.

## Verdict

**Not verifiable.** No persona margin was produced. Historically CRO-01 (High, no fixed-seed crops-only margin) and CRO-03 (zone VRI requires `realism_v1`) remain open; the mixed reference's seed 1-3 losses are not crops-only evidence.
