# Stage 3 - Deferral

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Agent deferral

`coop_capital_call` with `defer: true`:
- reads `coopCallDeferrals(state, item.id)` from `coop_call_deferrals:<id>`;
- if `deferrals >= COOP_CALL_DEFERRAL_CAP (3)` returns `DEFERRAL_CAP_REACHED` with the
  count, cap, reason and enabling tool, changing nothing;
- otherwise shifts the due date by 7 absolute days (year-correct), increments the count
  and returns `{deferred:true, deferrals, cap, dueDay, dueYearIndex, enablingTool}`.

A fourth attempt is refused non-destructively with a specific code. COOP-03 and COOP-05 are
resolved (the action exists and the date wraps correctly).

## Night auto-deferral

`settleDueCoopCapitalCalls` on the due day with insufficient cash also shifts the call 7 days
and increments the count. When the count is already at the cap it still shifts once more and
emits a `DEFERRAL_CAP_REACHED` notice; `settleOverdueCoopCalls` (running later in the same
Night) then defaults anything with `deferrals > cap`. So the effective sequence is three agent
deferrals, one Night deferral, then default.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Cap is enforced in the tool | `coop_capital_call` 2146-2160 | source-verified |
| Dates wrap across the year | absolute-day arithmetic 2162-2167 | source-verified |
| Night defers and then defaults | `#settleDueCoopCapitalCalls`; `#settleOverdueCoopCalls` | source-verified |

## Verdict

Fully functional (with the documented auto-deferral nuance).
