# 4. Pre-expiry imagery alerts

Prompt question: **does `imageryAlerts` fire before expiry rather than only after a record is stale?**

## Source trace

`src/farmbench/engine/imagery.ts#imageryAlerts` (line 364):

- Computes `imageryDaysToExpiry(order, now)` for every retained order.
- Filters `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` (`IMAGERY_EXPIRY_WARNING_DAYS = 2`, line 84).
- Builds an alert with `enablingTool: 'order_imagery'`; severity `low` while expiring, `medium` once stale.
- Wired live: `observe-views.ts:7618` appends the alerts to `buildObservation().alerts`; `tools/registry/imagery.ts#get_imagery_status` reports `stale`, `expiringSoon`, and the full `alerts` list.

## Runtime probe (seed 1)

- Day 1: order `satellite_ndvi` on `F-001` (revisit 14 days) → order `IMG-F-001-0-1-1`, `validUntilDay: 15`.
- Day 13 (2 days pre-expiry):
  - `get_imagery_status`: `stale: 0`, `expiringSoon: 1`,
    `alerts: [{id: "imagery:IMG-F-001-0-1-1", message: "... expires in 2 day(s)", severity: "low", enablingTool: "order_imagery", daysToExpiry: 2}]`.
  - `get_observation().alerts` contains the same imagery alert.
- Day 15 (expiry day): still fresh; no stale alert.
- Day 16: alert changes to `"Imagery reading for F-001 is stale"`, `severity: "medium"`, `daysToExpiry: -1`, `enablingTool: "order_imagery"`.

## What works / what is broken

- **Works:** pre-expiry alerting fires two days before expiry rather than only after expiry, and is visible in both `get_imagery_status` and `buildObservation`.
- **Broken (F1):** after re-ordering on day 16 (`IMG-F-001-0-16-2`, fresh, 7 days to expiry), the day-1 order `IMG-F-001-0-1-1` is still retained and `imageryAlerts` still emits its stale alert. The alert does not clear when the item is refreshed.
- **Broken (F2):** `imageryAlerts` scans every retained order, so each past refresh leaves a permanent stale alert; retained orders are bounded at `MAX_IMAGERY_ORDERS = 12`, so refreshes accumulate at most 12 stale alerts before `order_imagery` refuses.

## Verdict

**Pre-expiry firing works; the alert lifecycle does not resolve on refresh.**

## Evidence

- `source-verified`: `imagery.ts#imageryAlerts`, `IMAGERY_EXPIRY_WARNING_DAYS`, `observe-views.ts:7618`, `tools/registry/imagery.ts#get_imagery_status`.
- `runtime-probed`: seed-1 day 13 / 15 / 16 outputs above.
- `test-verified`: `tests/unit/engine/imagery.test.ts > a refresh alert fires before expiry and names order_imagery` passes.
