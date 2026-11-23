# Stage 4 — Pre-expiry imagery alerts

## Question

Does `imageryAlerts` fire before expiry rather than only after a record is stale?

## Intended contract (docs)

`lat.md/crops.md#Precision imagery and decision support:71-73` says `imageryAlerts` "surfaces stale readings" and that fresh readings can drive real per-zone irrigation multipliers. The audit persona treats an alert that appears only after expiry as a defect (`05-information-staleness-farmer.md` §2), and §3.4 asks specifically whether the alert fires pre-expiry. `lat.md/tools.md#Observations:19-25` expects alerts to reach `buildObservation` with a deadline/lever the agent can act on.

## What works

- The alert is live and wired to the agent surface. `imageryAlerts` is imported by `src/farmbench/engine/observe.ts:121` and spread into `allAlerts` at line 949; `get_observation` therefore shows it (probe day 16: `observationImageryAlertIds: ['imagery:IMG-F-001-0-1-1']`). It is also read by `get_imagery_status` (`tools/registry/imagery.ts:87`).
- The ordering is deterministic: alerts are sorted by severity then id (`observe.ts:970-973`, `alertPriority:2182-2187`), so a stale-imagery alert is reproducible in the prompt.

## What is broken or missing for an AI agent

- **The filter is strictly post-expiry.** `imagery.ts#imageryAlerts:302-307` computes `now = yearIndex*365 + day` and `valid = orderedYearIndex*365 + validUntilDay`, then keeps orders only when `now > valid`. For a day-1 satellite order with `validUntilDay: 15` (revisit 14 days, `imagery.ts:18-23,158`), nothing fires on days 1–15; the first alert is day 16. The seed-1 walk recorded `alerts 0` on days 1–15 and `alerts 1` on days 16–18.
- **Zero pre-expiry alerts across the whole season.** The 365-day probe tracked `preExpiryAlertDays: 0` while advancing 338 days to day 365. The mechanic never once warned before a record expired.
- **The alert is severity `low` with no lead time.** `imagery.ts:312` hard-codes `severity: 'low'` and the message has no expiry date or days-remaining; it sorts behind high/medium work-order alerts and is easy to miss in a 12k-character prompt.
- **The alert cannot drive a refresh.** Its shape is `{id, kind, message, severity}` (`imagery.ts:308-313`); it sets neither `requires` (the `AlertObservation` lever field, `observe.ts:303-304`) nor an enabling tool. Contrast wildlife alerts, which embed `use ${enablingTool}` in their message (`wildlife.ts:478-484`), and notice/deadline alerts, which carry `enablingTool` (`observe.ts:344,1009-1018`).
- **It never self-resolves.** The same low-severity alert persists for the rest of the year: 2 stale orders still alert at day 365 (`yearEvidence.finalImageryAlerts`), and `daysWithStaleAlert: 338` for a 2-order season.

## Fix

1. Change the filter in `src/farmbench/engine/imagery.ts#imageryAlerts:304-307` to a lead window, e.g.:
   `const leadDays = IMAGERY_PREEXPIRY_LEAD_DAYS (=3); const warnFrom = valid - leadDays; return now >= warnFrom && infoNotExpired(order, current);`
   so an "aging" alert appears before expiry and a distinct "expired" alert appears after.
2. Populate `requires: 'order_imagery'` and include `expiresOn: {yearIndex, day}` / `daysUntilExpiry` in the alert object; raise severity to `medium` when `daysUntilExpiry <= 3`, `high` once expired.
3. Stop emitting the alert after a bounded retention window and have `get_imagery_status` group orders by `fresh | aging | stale` so the agent can act on a single consolidated read.

## Evidence citations

`src/farmbench/engine/imagery.ts#IMAGERY_PRODUCTS:16-38`, `#orderImagery:152-161`, `#imageryAlerts:296-314`; `src/farmbench/engine/observe.ts:121,936-973,2182-2187`; `src/farmbench/engine/wildlife.ts:478-484`; `--seed 1` probe fields `imageryOrder.validUntilDay`, `imageryTimeline[14..17]`, `yearEvidence.preExpiryAlertDays`, `yearEvidence.finalImageryAlerts`.
