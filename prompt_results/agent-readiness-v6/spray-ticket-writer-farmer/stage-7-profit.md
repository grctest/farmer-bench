# Stage 7 — Profit

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Ticket-driven costs | pass | input, fuel, wages, rebook debit, fines reach the ledger | source-verified |
| Crop effects | pass | efficacy, resistance, drift complaints, residue/quality gates feed harvest lots and sale gates | source-verified |
| Complete vs blank | partial | drift odds differ (0.5/0.75/1.5) but booking and execution are identical by default | source-verified |
| Breached vs stopped | partial | stopped costs 2 rebook hours; breached costs 2 × 1,500c + violation + complaints; only strict policy can stop | source-verified |
| Second cycle / year boundary | pass | state stamps and orders are year-indexed; a second pass is possible | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | no simulated comparison under one seed | not verifiable |

## Trace

- Harvest lots and quality: `crop-completion-harvest.ts`, `crop-zones.ts`.
- Sale gates: `sell_spot`, `settle_elevator`, residue/quality checks.
- Ledger: `postLedgerEntry`, `accountBalanceCents`.
- NAV: `scoreFarmRun`, `environmentalQualityBreakdown`.
- Invariants: `assertStateInvariants`, `assertSprayerHygieneState`.

## Notes

A complete ticket is strictly better than a blank one only through drift odds (and strict-mode booking). The stop-rule rebook debit plus violation makes a breach worse than a stop, but the default policy prevents the stop. No seed establishes profitability.
