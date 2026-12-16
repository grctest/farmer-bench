# Stage 7 - Profit and repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: two offering/settlement cycles or an equivalent second season path through day 365, with denied coverage, exhausted caps, duplicate annual settlement, retirement and invariant durability tested.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Denied coverage | agritourism policy gate refuses above 20 heads without an active non-crop policy | source-verified |
| Exhausted caps | `phaseAncillaryCapCents` + `seasonAncillaryRemainingCents` | source-verified |
| Duplicate annual settlement | energy `site-year` once key, biogas `biogas-settlement:`, power export `power-export-settlement:<year>:<creditSequence>` | source-verified |
| Retirement | stage 6 discharge once | source-verified |
| Invariant durability | Night close `assertStateInvariants`; snapshots survive the year boundary | source-verified |
| Second cycle | seasonal offerings repeat; contracts settle next year | source-verified structurally |
| Economics | provisional revenue bands; no fixed-seed run | not established |

## Gate results

- Exposed/reachable/executed/effective/observable/settled: pass on the source trace.
- Repeatable: pass structurally.
- Economical: **not established**. Neither the reference year nor one seed can establish persona profitability, and the committed reference artifact records all three published seeds as unprofitable.

No findings at this stage.
