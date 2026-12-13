# Gate 6 - Observable and actionable

`irrigate` gates, `waterOpsAlerts`, `waterSystemStatus`, `winterisationStatus`,
`burstPipeOutcome` and infrastructure notices disclose cause, ids and deadline.

## Verified (source-verified)

- Irrigation gate refusals name code, field, right/well ids (where present) and
  enabling tools (`buy_water_right`, `repair_infrastructure_asset`,
  `end_day`).
- `winterisationStatus` exposes the day-280 deadline, days until, winterised day
  and enabling tool; burst status exposes `burstActive`/`burstUntilDay` and
  routes to `repair_burst_pipe`.
- `waterOpsAlerts` publishes frost, trough, pivot and drainage state.
- `waterSystemStatus` publishes supply, freeze and burst-spill containment.
- Infrastructure due/failure notices are once per asset per year with kind-
  specific codes and ids.
- Pump-dependent blocking names failed pump/well ids and `repair_infrastructure_asset`.
- Pivot uniformity notice names the under-watered share and recommends walking
  the pivot.

## Gaps

- Drought outlet decisions are not shown as a blocking alert at settlement; the
  advisory is returned only in the sale response data (F1).
- No alert warns that `inspect_pivot` wrote a uniformity reading; it is silent.

## Verdict

Actionable for every implemented loss path.
