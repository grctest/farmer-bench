# Stage 3 — Response

> Gate: each action is applied once and the remaining-action count falls correctly.

## Verdict

**Partially functional.** Once-only charging, duplicate rejection, remaining-action
folding and containment transition all work in source. Two defects remain: an escalated
incident is reset to `open` after a partial action (F113-01), and the response payload's
`deadlineDay` is recomputed from the response day (F113-04). A response also bypasses
worker-safety certification gates (F113-08).

## Evidence matrix

| Gate | Requirement | Current source | Result | Evidence class |
|---|---|---|---|---|
| Exposed | Response tool visible with incident id + action schema | `respond_to_incident` in `emergencyResponseToolEntries` (`registry/emergency-response.ts:47`), hand-written schema `:53-76` | Partial — no `required`/enum (F113-07) | source-verified |
| Reachable | Active incident can be responded to before deadline | `respondToIncident` accepts `open` or `escalated`; no phase/crew gate; requires cash (`:528-530`) | Pass | source-verified |
| Executed | Action applied once, record written once | `incidentResponseOnceKey` (`:478`) + `postOnceKeyedLedgerEntry`; duplicate action → `PRECONDITION_FAILED` (`:507-509`) | Pass | source-verified |
| Effective | Remaining actions count falls correctly | `actions` append + `remainingPlaybookActions` (`:334`, `:600`); `contained` when `actions.length >= profile.actions.length` | Pass | source-verified |
| Observable | Remaining actions, deadline, next enabling tool disclosed | response `data` returns `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool` | Partial — deadline drifts (F113-04) | source-verified |
| Recoverable | Rejects specifically and is retryable | `UNKNOWN_ID`, `VALIDATION_ERROR`, `PRECONDITION_FAILED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | Pass | source-verified |
| Durable | Cost posts once and survives tick/year | once-keyed ledger entry + persisted action record; `respondedByTick` | Pass | source-verified |
| Status integrity | Escalated state is preserved | `status: contained ? 'contained' : 'open'` (`:547`) | **Fail** (F113-01) | source-verified |

## Complete trace

### Public tool and schema

- `respond_to_incident`, domain `operations`, phase `M/A/E`, non-read-only
  (`registry/emergency-response.ts:47`).
- Schema (`:53-76`): `incidentId` / `incident_id` (string), `action` (string, no enum),
  `assetIds` / `asset_ids` (array of string); `additionalProperties:false`; **no
  `required` array**. Provider export canonicalises `incidentId` away in favour of
  `incident_id`; the handler still reads either spelling with `stringArgAny`.

### Registration and availability

- `emergencyResponseToolEntries` → `TOOL_REGISTRY` (`tools/registry.ts:183`).
- Provider-visible; `availableToolsForState` applies no domain/state predicate beyond
  phase `M/A/E`.

### Handler → engine

- Handler (`registry/emergency-response.ts:77-96`) reads `incidentId`/`incident_id`,
  `action` and optional `assetIds`; calls `respondToIncident`.
- On success it augments the payload with `scoreEventResponse` when an event is linked
  (`:97-124`; see [05-evidence.md](05-evidence.md)).

### Engine mutation (`respondToIncident`, `emergency-response.ts:489`)

1. Locate incident by id → `UNKNOWN_ID` if absent.
2. Reject `contained` (and any non-open/non-escalated) → `PRECONDITION_FAILED`.
3. Resolve action in `INCIDENT_PLAYBOOKS[kind].actions` → `VALIDATION_ERROR`.
4. `late = status === 'escalated'`; reject duplicate action → `PRECONDITION_FAILED`.
5. Reject `actions.length >= MAX_INCIDENT_ACTIONS` (8) → `RECORD_CAP_EXCEEDED`.
6. `onceKey = incidentResponseOnceKey(id, action)` = `settlement:incident-response:<id>:<action>`
   (`:478-486`). Look up `priorPosting`; if present, reuse the charged cents and do not
   post again.
7. If not previously posted and `cashCents < chargedCents` → `INSUFFICIENT_FUNDS`.
   `chargedCents = costCents * (late ? 1.5 : 1)` rounded (`:518-533`).
8. Append `{ action, yearIndex, day, costCents }`; `contained = actions.length >= total`;
   set `status = contained ? 'contained' : 'open'` (`:543-549`).
9. Post `repairs` debit / `cash` credit once (`:550-570`).
10. Apply `applyPlaybookAssetEffect` (replant seed/field, flood protection) (`:574-580`).
11. Return `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool`,
    `respondedByTick`, plus event metadata when present (`:597-618`).

### Scheduler / Night

- Response is synchronous in the tick; no work-order or crew scheduling is required.
- Night consequence is `advanceIncidentsNight` (`:695`, called `labor-system.ts:563`).

### Persisted state and invariants

- `actions` list on the incident, capped at 8; duplicate action guarded by code.
- `respondedByTick` stamped.
- Invariant `assertIncidentState` (`invariants-extra.ts:2434`) re-validates bounds and
  unique incident ids after each committed call (`dispatcher.ts:1660`).

### Observation and alerts

- `remainingActions` also surfaces through `incidentAlerts` (`:818`) → observation
  (`observe-views.ts:7611`).
- `get_incident_status` returns raw incidents + alerts + containment percentage.

### Ledger / NAV settlement

- Cost once per incident/action: `repairs` debit / `cash` credit.
- NAV reflects the reduced `finance.cashCents` (`scoring.ts:944`) and any
  `applyPlaybookAssetEffect` state change.

## Findings in this stage

- **F113-01 (Medium, still open):** escalated status is lost after a partial action.
- **F113-04 (Low, still open):** `deadlineDay` returned by the response is
  `clock.day + deadlineDays`, not the incident's opened deadline.
- **F113-08 (Low, new):** no worker-safety/PPE gate and no asset-id validation.

---

## Implementation status (2026-12-31)

Audit verdict above is the pre-remediation snapshot. Every finding in this stage is
now **Implemented and verified**; see [README.md](README.md) and
[findings-and-fixes.md](findings-and-fixes.md) for current status and evidence.
