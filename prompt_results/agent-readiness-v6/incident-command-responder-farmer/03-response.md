# Stage 3 — Response

**Stage verdict: Partially functional.** `respondToIncident` is exposed, reachable and executes a once-only real cash charge, and the remaining-action count falls correctly. Two defects remain: an escalated incident is reset to `open` by any partial response (F113-01), and the `deadlineDay` disclosed by a response is recomputed from the response day rather than the opening day (F113-04).

Gate table:

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `respond_to_incident` closed schema `{incidentId, incident_id, action}` |
| Reachable | Pass | Phase `M/A/E`; open or escalated incident plus a valid outstanding action |
| Executed | Pass | Action applied once; duplicate action → `PRECONDITION_FAILED` |
| Effective | Pass | `repairs`/`cash` posting once per action; cash and state updated |
| Observable and recoverable | **Fail (F113-04)** | `deadlineDay` drifts with response day; escalation state disappears from status |
| Settled and durable | Pass | `incidentResponseOnceKey` once-key heals dropped records without double charge |
| Repeatable and economical | **Fail (F113-01)** | Escalation reset removes the late surcharge after the first post-escalation action |

## Complete trace

| Element | Current-source detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + exact schema | `respond_to_incident`, domain `operations`, phase `M/A/E`, `inputSchema` object with `additionalProperties:false`, properties `incidentId` (string), `incident_id` (string), `action` (string). | `registry/emergency-response.ts#emergencyResponseToolEntries` (44–113) | source-verified |
| Registration / availability predicate | Order 95.2, no placeholder/agentSafe gate; admitted for morning/afternoon/evening; `get_incident_status` advertises `enablingTool:'respond_to_incident'`. | `registry/emergency-response.ts` (20–136); `registry.ts#isAgentAdmitted` | source-verified |
| Handler | Resolves `incidentId` via `stringArgAny`, calls `respondToIncident(state, incidentId, action, state.clock)`, then computes advisory `scoreEventResponse` from the linked event's severity/stage. | `registry/emergency-response.ts` (70–111) | source-verified |
| Engine mutation | Checks status `open` or `escalated`, valid action id, no duplicate action, `MAX_INCIDENT_ACTIONS` cap, cash ≥ charge; charges base cost or `×1.5` when `late`; appends `IncidentActionRecord`; sets status `contained ? 'contained' : 'open'`; sets `respondedByTick`; applies asset effects; refreshes cash from the ledger. | `engine/emergency-response.ts#respondToIncident` (443–572) | source-verified |
| Scheduler / Night caller | Response is synchronous through the dispatcher; no scheduler involvement. Escalation and loss accrual are handled at Night by `advanceIncidentsNight` (see `04-containment.md`). | `engine/labor-system.ts#runNightDomainPasses` (531) | source-verified |
| Persisted state + invariants | `extendedSystems.incidents[index]` replaced with `updated`; `assertIncidentState` validates actions ≤ 8 and boolean `lossPosted`. | `emergency-response.ts` (525–547); `invariants-extra.ts#assertIncidentState` (2132–2154) | source-verified |
| Observation / alert | Result returns `contained`, `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool`, `respondedByTick`, plus event fields and protection flags. **F113-04:** `deadlineDay = clock.day + profile.deadlineDays` (line 553), while `incidentAlerts` uses `incident.openedDay + profile.deadlineDays` (line 760) and `disaster-recovery-view.ts` line 254 uses the opened day. | `respondToIncident` (549–571); `#incidentAlerts` (737–763); `disaster-recovery-view.ts` (244–269) | source-verified |
| Ledger / NAV settlement | `postOnceKeyedLedgerEntry(..., onceKey, [repairs debit, cash credit])`; if the once-key already exists, charge is reconstructed from the prior posting and no new entry is posted; cash is set from `accountBalanceCents`. | `emergency-response.ts#incidentResponseOnceKey` (431–440), `respondToIncident` (466–543); `ledger.ts#postOnceKeyedLedgerEntry` (283) | source-verified |
| Escalation semantics | `late = incident.status === 'escalated'` (line 459) drives the 1.5× surcharge; **F113-01:** line 500 then rewrites status to `'open'` whenever the incident is not fully contained. | `respondToIncident` (459, 497–502) | source-verified |

## Remaining-action arithmetic (source-verified)

`remainingPlaybookActions` (lines 289–298) subtracts the set of recorded action ids from the kind's action list, so each successful call reduces `remainingActions` by exactly one and full completion yields `contained:true` (`actions.length >= profile.actions.length`, line 496). Duplicate actions are rejected before any charge (460–462).

## Evidence matrix

| Material claim | Class | Source |
|---|---|---|
| Response tool has a closed, handler-aligned schema and is provider-visible | source-verified | `registry/emergency-response.ts` 44–113; `registry.ts#TOOL_REGISTRY` |
| One action = one balanced ledger posting under a persisted once-key | source-verified | `respondToIncident` 466–523; `ledger.ts#postOnceKeyedLedgerEntry` |
| Remaining-action count falls by one per successful call | source-verified | `remainingPlaybookActions` 289–298; `respondToIncident` 487–496, 552 |
| Partial response on an escalated incident sets status back to `open` | source-verified | `respondToIncident` 497–502 |
| Response-day deadline disagrees with alert/status deadline | source-verified | `respondToIncident` 553 vs `#incidentAlerts` 760, `disaster-recovery-view.ts` 254 |
| Response cost changes cash and therefore scored NAV | source-verified | `respondToIncident` 538–543; `scoring.ts` 839, `#computeNav` 1032 |
| A live response posts its charge exactly once at runtime | **not re-probed** | no dispatcher probe authorized |
| Prior audit said `respondToIncident` was dead | historical | prompt resolved-item note; re-confirmed live |

## Findings touching this stage

- **F113-01 (Medium):** escalation reset. Exact fix: in `engine/emergency-response.ts#respondToIncident`, replace `status: contained ? 'contained' : 'open'` with `status: contained ? 'contained' : incident.status === 'escalated' ? 'escalated' : 'open'`.
- **F113-04 (Low):** deadline drift. Exact fix: in the same function, derive `deadlineDay` from `incident.openedDay + profile.deadlineDays` (and expose an absolute-day field for cross-year openings), matching `#incidentAlerts`.

Paired positive/negative regression scenarios for both are in `findings-and-fixes.md`.
