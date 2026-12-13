# Stage 4 - Containment

`incidentContainmentRate` and the per-incident containment fraction are live: the
Night loss is scaled by how much of the playbook was completed, and each overdue
window posts at most one once-keyed loss, bounded at four per incident.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_incident_status` | Order 95.3, read-only, phase `*` | Registry invoke | `incidentContainmentRate(state)` | - | - | Returns `containmentPct` and `enablingTool` | - | `src/farmbench/tools/registry/emergency-response.ts:97-118` | source-verified |
| Rate | Same | Same | Same | `round(contained / total x 100)`, 100 when no incidents | - | Counts every persisted incident, including prior seasons | - | - | `src/farmbench/engine/emergency-response.ts#incidentContainmentRate` | source-verified |
| Loss bound | engine | `advanceIncidentsNight` | Night pass | `loss = round(lossPerDay x (1 - containmentFraction x 0.75) x compoundFactor)`; compound factor 1..2 from the active event | Night | Per-deadline once-key `settlement:incident-loss:<id>:<kind>:<due>`; `lossDeadlineKeys` bounded to 4; `lossCount` capped by `MAX_UNMITIGATED_LOSSES` 4 | Incident alert severity high | `losses` debit / `cash` credit | `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight:619-731`, `#MAX_UNMITIGATED_LOSSES` | source-verified |
| Once per overdue window | Same | Same | Same | A `lastLossAbsoluteDay` guard prevents a second charge inside the same deadline window; an existing ledger key heals a dropped marker | Night | Ledger is authoritative | - | - | `src/farmbench/engine/emergency-response.ts:651-682` | source-verified |
| Cap behavior | Same | Same | Same | After four losses the incident stops charging but stays `escalated` and occupies an incident slot | Night | No archival | - | - | `src/farmbench/engine/emergency-response.ts:657-658` | source-verified |
| Compound loss | Same | Same | Same | Active catalog event with `compoundFactor` multiplies the loss, capped at 2 | Night | - | - | - | `src/farmbench/engine/emergency-response.ts:627-638` | source-verified |

## Walk decision

- `incidentContainmentRate` bounds the loss: **present** (the fraction reduces
  the Night charge by up to 75%).
- An overdue window charges the published amount once: **present** per window,
  with a deliberate four-loss cap.
- Fully functional: **yes**; the cap and the lack of archival are recorded as
  F113-03.
