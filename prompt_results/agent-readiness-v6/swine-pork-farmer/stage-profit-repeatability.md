# Stage 7: Profit and repeatability

Settle costs once, include all assets/liabilities in NAV, repeat a cycle and test rollback through day 365.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_financial_summary`-style reads, `scoreFarmRun`, `computeDetailedNav` at season end. |
| Schema | read-only reporting. |
| Registration/availability | scoring is a reporting pass, not a tick (`systems.ts:140`). |
| Handler | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`. |
| Engine mutation | none at scoring. |
| Scheduler/Night caller | season attempt and Night ledger. |
| Persisted state/invariants | ledger, inventory, `assertStateInvariants`. |
| Observation/alert | terminal NAV readout. |
| Ledger/NAV | holding and forced bases. |
| Source symbol | `src/farmbench/engine/scoring.ts#computeDetailedNav`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: reporting only.
2. Registration: n/a.
3. Availability: n/a.
4. Handler: scores from persisted state.
5. Engine mutation: none.
6. Night: costs settled by Night.
7. Invariants: validated at terminal.
8. Observation: NAV fields.
9. Ledger: single postings.
10. Evidence: source-verified.

## Verdict

Technical support: source-complete. Economic viability: **not established**; no fixed-seed 365-day run was executed, so repeatability and profitability are not proven. The two Low findings in [findings-and-fixes.md](findings-and-fixes.md) touch helper/constant drift, not the core loop.
