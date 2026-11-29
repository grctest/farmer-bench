# Stage 6 — Cost settlement

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | scheduler/machinery/coop Night systems | live callers | source-verified |
| Reachable | state.scheduled bookings | state-derived | source-verified |
| Executed | `coop-system.ts#settleDueContractorBookings`; `machinery-system.ts` | Night runs | source-verified |
| Effective | crew/expense, fuel/wear/repair, harvested value reconcile | once | source-verified |
| Observable | ledger + observation | visible | source-verified |
| Settled | single ledger/NAV posting; invariants | source-verified |
| Repeatable | second Night pass does not re-post | source-verified |

## Complete trace

Immediate crew charges, deferred contractor scheduled items and machinery Night operations are traced to one ledger and NAV. No duplicate crew/fuel/wear charge is source-verified. No finding.
