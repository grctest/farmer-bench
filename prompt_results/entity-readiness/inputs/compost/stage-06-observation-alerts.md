# Stage 06 — Observation and alerts

**Stage verdict: partially functional.** Inventory, active records, factors,
remaining days and caps are disclosed by `get_amendment_status`,
`get_inventory` and the field observation slice; expiry/over-application alerts
name an enabling tool. The allowed **stage window** is hidden and empty compost
inventory has no next-tool hint (M-2). Expired records are invisible to
`amendmentAlerts` (C-2).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Status tool lists field amendment records and factors | pass | source-verified | `get_amendment_status` (`registry/soil-amendments.ts:84-116`) returns `records`, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa` |
| Field observation slice discloses `active` flag and remaining days | pass | source-verified | `amendmentProfile` rows (`observe-alerts.ts:4094-4132`) have `durationDays`, `elapsedDays`, `remainingDays`, `active`; `get_amendment_status` returns the raw records |
| Observation discloses caps, penalty, profiles | pass | source-verified | `amendmentProfile` (`observe-alerts.ts:4134-4149`): `slotsUsed`, `slotsCap`, `uptakeCap`, `maxActivePerId`, `penaltyCentsPerAcre`, `profiles` |
| Inventory readable | pass | source-verified | `get_inventory` (`registry/observe.ts:478-502`); lots carry `productId`, `quantity`, `unit`, `valueCents` |
| Expiry alert fires within 30 days | pass | source-verified | `amendmentAlerts` (`soil-amendments.ts:420-429`), `AMENDMENT_EXPIRY_ALERT_DAYS = 30` |
| Over-application alert observable | pass | source-verified | `soil-amendments.ts:407-418`, id `amendment:over_applied:…` |
| Alerts joined into `buildObservation` | pass | source-verified | `observe-views.ts:7642` (`soilAmendmentAlerts(state)`), `buildObservation` calls `buildObservationTail` (`observe.ts:5519`) |
| Alerts name the next enabling tool | partial | source-verified | alerts return `enablingTool: 'apply_soil_amendment'`; no hint for `order_input` when inventory is empty, and no hint for the window |
| Allowed application window disclosed | **fail** | source-verified | `AMENDMENT_OUT_OF_WINDOW_STAGES` never appears in status/observation (M-2) |
| Expired records surfaced for cleanup | **fail** | source-verified | `amendmentAlerts` skips `!isActiveAmendment` (`soil-amendments.ts:405`) (C-2) |

## End-to-end trace

- **Public tools:** `get_amendment_status` (read, phase `*`),
  `get_inventory` (read, `*`), `get_field_status`, `get_observation`.
- **Handler:** `soilAmendmentToolEntries[1].invoke`
  (`registry/soil-amendments.ts:92-116`), calling `amendmentUptakeFactor`,
  `amendmentWaterFactor`, `amendmentNitrogenCredit`.
- **Engine mutation:** none (read-only); the status handler echoes unused
  declared paging/zone args (`fromDay`, `toDay`, `limit`, `yearIndex`, `zoneId`)
  in `ignoredArgs`.
- **Scheduler/Night caller:** none; observation is built on demand and by
  `buildObservation` (`observe.ts`).
- **Persisted state:** reads `state.fields[].amendments`, `state.clock`,
  `state.inventory`.
- **Ledger/NAV:** none (read-only).
- **Observation/alerts:** `get_amendment_status` data; `buildObservation` alerts
  `amendment:expiring:*`, `amendment:over_applied:*`; `fieldDecisionProjection`
  exposes `amendmentProfile` (profiles, caps, per-record rows).

## Notes

- The status response returns `records` verbatim (including `untilYearIndex`),
  matching the docs; the `added`/`provenance` fields are absent (not needed).
- `get_amendment_status` does not include `action` in its provider schema; it
  is read-only and needs only `field_id`. The provider schema key list is
  `days, field_id, fromDay, limit, mode, toDay, yearIndex, zone_id, dry_run`.
- The field's `explain` block (`harvestExplainView`) does not name the amendment
  channel; the agent sees physical/quality effects only via factors.
- Runtime path not probed.

