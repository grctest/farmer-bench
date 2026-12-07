# Stage 7: Profit

Reconciling a fixed-seed 365-day solo year through owner hours, machinery/fuel, input costs and sales to cash and NAV.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | N/A | `get_profit_levers`, scoring. |
| Reachable | N/A | |
| Executed | Not re-probed | No dispatcher probe authorized. |
| Effective | Not verifiable | No fixed-seed no-hire margin. |
| Observable | Partial | `engine/scoring.ts#scoreFarmRun`. |
| Settled | Partial | `engine/ledger.ts#postLedgerEntry`; no reconciled sum produced. |
| Repeatable | Not verifiable | Second solo cycle not measured. |

## Trace

- Public tool/action: `get_profit_levers`; sale/ledger tools.
- Registration/availability: N/A.
- Handler: N/A.
- Engine mutation: ledger and scoring.
- Scheduler/Night caller: Night settlement (`lat.md/finance.md#Night settlement`).
- Persisted state/invariants: cash, debt, inventory, NAV.
- Observation/alert: profit levers.
- Ledger/NAV: `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`.
- Source symbol: `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Evidence class: historical/committed-artifact.

## Verdict

**Not verifiable.** No persona margin was produced. Historically SOLO-01 (High) remains open; `runner/scripted.ts#runScriptedFarmYears` and the shipped baseline are dated artifacts, never proof of a profitable no-hire persona.
