# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Ranked Critical / High / Medium / Low. No Critical, High or Medium findings were
proven in this window.

## F16-A (Low) — Incident loss recurrence is not observable from alerts

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/emergency-response.ts#incidentAlerts` (lines 653-679); `#advanceIncidentsNight` (lines 556-650)
- **Why:** `advanceIncidentsNight` posts one unmitigated-loss ledger entry per
  deadline window and increments `incident.lossCount` up to `MAX_UNMITIGATED_LOSSES`
  (4). But `incidentAlerts` only reports `message`, `remainingActions` and
  `deadlineDay`; it never exposes `lossCount`, `lossPosted`, `lastLossAbsoluteDay`
  or the cumulative cents charged. After the first escalation an agent reading
  alerts cannot tell how many losses have been charged or when the next will land.
  The original note ("charges one then escalates, so later-night recurrence is not
  observable") is partly stale: the ledger *does* recur each deadline window
  (deduped by `lossDeadlineKeys`), but the *observation* is still missing.
- **Exact fix:** In `incidentAlerts`, add `lossCount: incident.lossCount ?? 0`,
  `lastLossDay: incident.lastLossAbsoluteDay ?? null` and `lossCap: MAX_UNMITIGATED_LOSSES`
  to the returned record (and to the alert's `message`). Optionally expose
  `lossPosted` in `get_incident_status`.
- **Positive regression:** open a `barn_fire`, take no action, advance two deadline
  windows; the alert reports `lossCount: 2` and the ledger holds two distinct
  unmitigated-loss postings.
- **Negative regression:** fully contain an incident before its deadline; the alert
  reports `lossCount: 0` and no unmitigated-loss posting exists.

## Resolved / not reproducible

- **F16-01 (state-derived claim documents):** `report_crop_loss` now derives
  document completeness from `claimDocumentsFiledForCrop(state, …)` and ignores the
  caller's `documentsComplete` (insurance.ts:403-409, 507-511). Confirmed in source.
