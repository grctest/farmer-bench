# Stage 5 — Alerts

Engine helper: `advancedReproductionAlerts`; observation fan-in.
Evidence class: **source-verified** only.

## Verdict

**Partially functional.**

- Pending protocols produce a medium alert (`Timed AI due on <herd>`); overdue
  protocols produce a high alert with `enablingTool:
  'get_advanced_reproduction_status'`. Alerts are merged into
  `buildObservation`.
- **Gaps:** alerts exist only while a protocol is unfinished, so a **failed
  conception** (completed, `succeeded:false`) produces no alert or notice and no
  next enabling action; the alert message names the herd but not the AI date;
  `scheduled` calving alerts associate by species (`productId`), so multiple
  herds of the same species can clear or retain the wrong forecast row
  (AR-05, AR-06).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — alert helper | Pass | `engine/advanced-reproduction.ts#advancedReproductionAlerts` | source-verified |
| Executed — merged into observation | Pass | `observe-views.ts:7619` within the `alertFanIn`; `buildObservation` publishes it | source-verified |
| Observable — pending AI alert | Pass | `id: repro:<protocolId>`, kind `event`, severity `medium`, `requires`, `enablingTool: 'get_advanced_reproduction_status'` | source-verified |
| Observable — overdue severity | Pass | `now > due` → severity `high`, message suffix `(overdue)` | source-verified |
| Observable — failure recovery | **Fail** | completed protocols are skipped; no notice or alert for `succeeded:false`; agent must poll status | source-verified |
| Observable — AI date in message | Partial | message omits the date; status returns `aiDay`/`aiYearIndex` | source-verified |
| Persistence across Night | Pass | protocol records persist in `herd.advancedReproduction`; alerts are derived each read | source-verified |
| Duplicate alert ids | Pass | one alert per protocol id | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool | none direct (observation) |
| Exact schema | `AlertObservation` fan-in |
| Registration/availability | `observe-views.ts` (built every observation) |
| Handler | n/a |
| Engine | `engine/advanced-reproduction.ts#advancedReproductionAlerts` |
| Engine mutation | none (pure read) |
| Scheduler/Night caller | n/a |
| Persisted state | `herd.advancedReproduction.protocols` |
| Observation/alert | `buildObservation` alert list |
| Ledger/NAV | none |
| Source symbols | `advancedReproductionAlerts`, `observe-views.ts`, `observe.ts#buildObservation` |

## Notes

- `scheduled` `parturition` rows carry `productId = recipient.speciesId`, so the
  calving alert (observe-alerts.ts) and the due-row purge (livestock.ts) both
  look up a herd by species, not by herd id; with several herds of one species
  this can mis-attribute. Product-quality gap, not a core-loop blocker.

