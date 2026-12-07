# Stage 8: Profit

Reconciling a fixed-seed 365-day layer and/or broiler cycle through feed, bedding, health, predation, labour and sale revenue to cash, receivables, inventory and NAV.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | N/A | No single profit tool; `get_profit_levers` and scoring expose levers/results. |
| Reachable | N/A | |
| Executed | Not re-probed | No dispatcher probe authorized; no model provider run. |
| Effective | Not verifiable | No fixed-seed poultry-only margin exists. |
| Observable | Partial | `engine/scoring.ts#scoreFarmRun` includes herd value; exact poultry NAV lines not re-traced. |
| Settled | Partial | Ledger postings exist per stage; no reconciled fixed-seed sum was produced here. |
| Repeatable | Not verifiable | Second-cycle economics not measured. |

## Trace

- Public tool/action: `get_profit_levers`, sale/ledger tools.
- Registration/availability: N/A.
- Handler: N/A.
- Engine mutation: ledger and scoring.
- Scheduler/Night caller: Night settlement (`lat.md/finance.md#Night settlement`).
- Persisted state/invariants: cash, inventory, herd value.
- Observation/alert: profit levers.
- Ledger/NAV: `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`.
- Source symbol: `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Evidence class: historical/committed-artifact.

## Verdict

**Not verifiable.** Source arithmetic cannot prove persona profitability, and no fixed-seed layer/broiler-only margin was produced. This is the historically open CHK-01 (High) and remains unverified here; the mixed reference driver's losses on seeds 1-3 are not persona evidence.
