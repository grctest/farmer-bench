# Stage 4 - Pre-expiry imagery alerts

Verdict: **works**. `imageryAlerts` fires two days before expiry and names `order_imagery`.

## What the stage promises

`imageryAlerts` should fire before expiry rather than only after a record is
stale.

## What the code does

- `src/farmbench/engine/imagery.ts#IMAGERY_EXPIRY_WARNING_DAYS` = 2 (84).
- `imageryDaysToExpiry` (104-109) returns `expiry - current` (positive while
  fresh).
- `imageryAlerts` (364-379) filters `days < 0 || days <= 2` and maps each to an
  alert with `enablingTool: 'order_imagery'`, a message ("expires in N day(s)"
  or "is stale") and `daysToExpiry`.
- Aggregated into the observation at
  `src/farmbench/engine/observe-views.ts:4404`; also counted by
  `get_imagery_status` (`src/farmbench/tools/registry/imagery.ts:97`).

## What works

- The warning window is genuinely before expiry (2 days early), so the agent can
  refresh in time.
- The alert names a tool that is registered (`order_imagery`,
  imagery.ts registry:26-52).
- Stale orders keep alerting after expiry rather than silently disappearing.

## What is missing

- The alert is only useful while `order_imagery` can still run; the unpruned
  12-order cap can make it permanently fail (ST-01).
- Severity is inverted: an already-stale order is `low`, an expiring one is
  `medium` (imagery.ts:376) - ST-03.
- `get_imagery_status.stale` counts expiring and expired together (ST-04).

Runtime: **not re-probed**.
