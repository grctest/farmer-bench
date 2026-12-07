# Stage 4 - Containment

`incidentContainmentRate` bounds the loss; an overdue day charges the published amount once.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Containment rate | Pass | Contained / total, 0..100 (`emergency-response.ts:681-689`), published by `get_incident_status` (`113`) |
| Overdue loss | Pass | [[src/farmbench/engine/emergency-response.ts#advanceIncidentsNight]] posts `lossPerDayCents * (1 - containment*0.75) * compound` once per deadline key (`556-650`) |
| Once-per-day | Pass | `lastLossAbsoluteDay` + `lossDeadlineKeys` guard duplicates (`589-604`) |
| Bounded | Pass | `MAX_UNMITIGATED_LOSSES = 4` stops compounding (`596`) |
| Live Night caller | Pass | `advanceIncidentsNight` called from `labor-system.ts:498` |
| Cash safety | Note | Loss posts the full amount without capping at cash (`610-626`); cash may go negative (consistent with other expense posts) |

## Trace

- Engine: `incidentContainmentFraction` = actions / playbook length (`174-181`).
- Compound factor from active events capped at 2 (`565-576`).
- Persisted state: `lossCount`, `lossDeadlineKeys`, `lastLossAbsoluteDay`, `status: escalated`.
- Ledger/NAV: loss debit reduces cash and NAV.
- Source symbol: [[src/farmbench/engine/emergency-response.ts#advanceIncidentsNight]]. Evidence class: **source-verified**.

Fully functional.
