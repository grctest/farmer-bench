# 04 — Stale alert timing

## Scope

Confirm `imageryAlerts` fires before expiry as well as at and after expiry,
and that the alert carries the timing (`daysToExpiry`) and severity an agent
needs to act.

## What the docs promise

- `lat.md/crops.md#Precision imagery and decision support`: `imageryAlerts`
  surfaces stale readings; alerts fire from
  `IMAGERY_EXPIRY_WARNING_DAYS` (2) days before expiry so a reading can be
  refreshed rather than silently going stale.
- `lat.md/tools.md#Observations`: advice reads inside the two-day expiry window
  surface as observation alerts; the observation carries alerts and deadlines.

## What the code does (source-verified)

- `src/farmbench/engine/imagery.ts#IMAGERY_EXPIRY_WARNING_DAYS = 2` (line 84).
- `src/farmbench/engine/imagery.ts#imageryAlerts` (line 364) maps each order to
  `imageryDaysToExpiry` and filters with
  `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` (line 368). The first
  disjunct is redundant (any negative day already satisfies `<= 2`) but
  harmless.
- Messages: `days < 0` → `"Imagery reading for <field> is stale"`;
  otherwise → `"Imagery reading for <field> expires in <n> day(s)"`.
  Severity: `medium` when stale, `low` while expiring; `enablingTool:
  order_imagery` on every alert.
- `imageryAlerts` is merged into the observation alert fan-in at
  `src/farmbench/engine/observe-views.ts:7618`, sorted by priority and id.
  `get_imagery_status` (`tools/registry/imagery.ts:75`) publishes the same
  alert list plus `stale` (`daysToExpiry < 0`) and `expiringSoon`
  (`daysToExpiry >= 0`) counts.
- There is no "already alerted" guard: an order past its warning window keeps
  returning the alert each day until replaced. The alert id is stable
  (`imagery:<orderId>`), so the same reading does not produce duplicates.

## Probe evidence (`--seed 1`)

Clock-injected seed-1 state (`probes/probe-03-stale-alert-timing.seed1.out`),
satellite NDVI ordered day 1 (valid until day 15):

| Day | daysToExpiry | fresh | stale / expiringSoon | Alert | Severity |
|---|---|---|---|---|---|
| 1 | 14 | true | 0 / 0 | none | — |
| 12 | 3 | true | 0 / 0 | none | — |
| 13 | 2 | true | 0 / 1 | expires in 2 day(s) | low |
| 14 | 1 | true | 0 / 1 | expires in 1 day(s) | low |
| 15 | 0 | true | 0 / 1 | expires in 0 day(s) | low |
| 16 | −1 | false | 1 / 0 | is stale | medium |
| 17 | −2 | false | 1 / 0 | is stale | medium |

The alert is present in `observation.alerts` (same id/severity/enablingTool)
on every day from day 13, and the field slice's `enablingTool` switches from
`apply_imagery_prescription` to `order_imagery` on day 16.

Live loop (`probes/probe-06-live-day-loop.seed1.out`, no clock injection):
day 1 order → `advance_one_day` (day 2, daysToExpiry 13) → `end_phase`
wake-in-11 (day 13, alert "expires in 2 day(s)") → `advance_one_day` days 14,
15, 16 reproduces the same boundary live.

## Verdict

**Pass.** `imageryAlerts` fires **before** expiry (2-day lead), at expiry, and
after expiry with a severity escalation; it does not wait until after expiry.
The "after expiry only" suspicion in the prompt is not present in the current
tree.

