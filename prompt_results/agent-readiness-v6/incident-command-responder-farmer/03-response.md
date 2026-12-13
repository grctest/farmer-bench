# Stage 3 - Response

Each action is applied once and charged once through a ledger once-key; the
remaining-action list is recomputed from persisted actions. One state bug
remains: responding to an escalated incident resets its status to `open`.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `respond_to_incident` (`incidentId`/`incident_id`, `action`) | Order 95.2, phase `M/A/E` | Registry invoke | `respondToIncident` | - | - | Returns `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool` | - | `src/farmbench/tools/registry/emergency-response.ts:44-96` | source-verified |
| Reachable | Same | Incident must be `open` or `escalated` | Same | `PRECONDITION_FAILED` for contained/unknown status | - | - | - | - | `src/farmbench/engine/emergency-response.ts:446-452` | source-verified |
| Charged once | Same | Same | Same | `onceKey = settlement:incident-response:<incidentId>:<action>`; a prior posting reuses its repairs debit instead of charging again | - | Ledger once-key is authoritative; a dropped action record heals | - | `repairs` debit / `cash` credit; cash re-read from the ledger | `src/farmbench/engine/emergency-response.ts#incidentResponseOnceKey`, `#respondToIncident:463-520` | source-verified |
| Late pricing | Same | Same | Same | Escalated incidents pay `round(cost x 1.5)` | - | - | - | - | `src/farmbench/engine/emergency-response.ts:456,470-480` | source-verified |
| Status update | Same | Same | Same | `status: contained ? 'contained' : 'open'` - an escalated incident that is not yet contained becomes `open` | - | Loses the escalated flag after one action | - | - | `src/farmbench/engine/emergency-response.ts:493-499` | source-verified |
| Asset effects | Same | Same | Same | `applyPlaybookAssetEffect`: replant seed lot / replanted stand, flood machine/structure protection, cold-store flag | - | Flags persist until the next real flood | - | Seed lot valued at the action cost | `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` | source-verified |
| Cash gate | Same | Same | Same | `INSUFFICIENT_FUNDS` when cash < charge and no prior posting | - | - | - | - | `src/farmbench/engine/emergency-response.ts:481-483` | source-verified |
| Remaining count | Same | Same | Same | `remainingPlaybookActions` = playbook ids minus persisted action ids | - | Monotone falling | - | - | `src/farmbench/engine/emergency-response.ts:286-295` | source-verified |
| Deadline field | Same | Same | Same | Returns `deadlineDay: clock.day + deadlineDays` (response day), while alerts and the loss clock use `openedDay + deadlineDays` | - | Inconsistent by elapsed days | - | - | `src/farmbench/engine/emergency-response.ts:550,757` | source-verified |

## Walk decision

- Each action applied once: **present** (ledger once-key plus persisted action list).
- Remaining-action count falls correctly: **present**.
- Escalation state preserved: **no** (F113-01).
- Reported deadline accurate: **no** (F113-04).
