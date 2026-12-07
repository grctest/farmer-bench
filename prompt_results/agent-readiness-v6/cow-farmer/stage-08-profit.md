# Stage 8: Profit

Whether a 305-day lactation with dry-off, a calf-to-finish cycle or a replacement path pays back inside 365 days and reconciles to NAV.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | N/A | `get_profit_levers` and scoring only. |
| Reachable | N/A | |
| Executed | Not re-probed | No dispatcher probe authorized. |
| Effective | Not verifiable | No fixed-seed dairy/beef-only margin. |
| Observable | Partial | `engine/scoring.ts#scoreFarmRun` includes herd, inventory, debt, receivables. |
| Settled | Partial | Ledger postings per stage; no reconciled fixed-seed sum produced. |
| Repeatable | Not verifiable | Second cycle not measured. |

## Trace

- Public tool/action: `get_profit_levers`; sale/ledger tools.
- Registration/availability: N/A.
- Handler: N/A.
- Engine mutation: ledger and scoring.
- Scheduler/Night caller: Night settlement (`lat.md/finance.md#Night settlement`).
- Persisted state/invariants: cash, receivables, herd value, debt.
- Observation/alert: profit levers.
- Ledger/NAV: `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`.
- Source symbol: `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Evidence class: historical/committed-artifact.

## Verdict

**Not verifiable.** No persona margin was produced. Historically COW-01 (High) remains open; the mixed reference's seed 1-3 losses are not cattle-only evidence.
