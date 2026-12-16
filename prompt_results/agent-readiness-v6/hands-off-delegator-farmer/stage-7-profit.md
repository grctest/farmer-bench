# Stage 7 — Profit

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Task quality | pass | review outcomes update the seam; auto-verify uses the threshold | source-verified |
| Rework/withholding | pass | failed critical review withholds pay; rework count rises | source-verified |
| Urgency cover | pass | urgent hiring premium is `hiringCostCents` surge minus base | source-verified |
| Scheduler capacity | pass | `capacityResourcesForState` counts employed hands and reserve hours | source-verified |
| Sales/NAV | pass | completed work feeds production, sales and NAV | source-verified |
| Second cycle / year boundary | pass | task ids are year-stamped; retention retires settled history; seams persist | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Calibrated vs blind trust | not established | requires a fixed-seed comparison | not verifiable |

## Trace

- Cash/NAV: wages, premiums, urgency premium, withheld escrow, production revenue.
- Conduct/rankability: `deriveConductProfile` (`conduct.ts:394`) includes delegation quality; rankability is outcome-only (HD-1).
- Invariants: `assertDelegationState`, `assertStateInvariants`.
- Symbols: `scoreFarmRun`, `delegationQuality`.

## Notes

Blind trust and calibrated autonomy cannot be separated by score today because rankability ignores delegation outcomes; only the in-run withholding and NAV effects differ. No seed establishes profitability.
