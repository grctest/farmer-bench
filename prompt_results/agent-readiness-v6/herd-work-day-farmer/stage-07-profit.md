# Stage 7: Profit

Whether session, drench, treatment, power and follow-up costs reconcile against weight, condition, mortality, withdrawal-blocked sales and NAV, and whether the strategy is economical.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | Session costs post at booking (`engine/herd-work.ts:283-299`); overtime posts once-keyed (`:155-166`). |
| Reachable | Verified | Every cost path is reachable from stage 2–5 tools. |
| Executed | Verified (symbol) | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `accountBalanceCents`, `computeNav`. |
| Effective | Not verifiable | No fixed-seed muster-season margin. |
| Observable | Verified | `manage_herd_work status`, ledger balances, welfare report. |
| Settled | Verified (symbol) | Balanced postings and cash recomputation in the overtime path. |
| Repeatable | Not verifiable | Repeated weigh/drench cycles across a year boundary were not run. |

## Trace

- Public tool/action: all of the above plus `get_financial_report`.
- Registration/availability: n/a.
- Handler: schedule/weigh/trim/drench plus Night fridge.
- Engine mutation: ledger, cash, herd weight/condition/treatments.
- Scheduler/Night caller: labor-system fridge pass.
- Persisted state/invariants: ledger, `HerdWorkState`, treatments.
- Observation/alert: due and fridge alerts.
- Ledger/NAV: booking cost (sunk), overtime, withdrawal-blocked sales, weight-driven value.
- Source symbol: `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: source-verified for posting; not verifiable for margin.

## Verdict

**Not verifiable** for economic viability. Costs are posted correctly, but no seed-42 season establishes that mustered work pays for itself, and the booking fee is sunk with no cancellation.
