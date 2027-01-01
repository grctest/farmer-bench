# Findings and fixes — incident-command responder farmer

Re-derived on 2026-12-28 from the current tree for
`prompts/scenario-prompts/113-incident-command-responder-farmer.md`.
Method: static source verification; evidence class `source-verified`. No dispatcher probe
was executed, so no `runtime-probed` claims are made.

Resolved items from the remediation notes are **not** re-reported as open: the live
callers for `INCIDENT_PLAYBOOKS`, `respondToIncident`, `incidentContainmentRate`,
`emergencyResponseToolEntries` and `scoreEventResponse` were confirmed, and the
advisory-only response score is disclosed (`response.advisory: true` in
`disasterRecoveryView`; `responseBasis: 'ADVISORY_ONLY'` when no event is linked).

---

## F113-01 — Medium — Responding to an escalated incident resets it to `open`

- **Status:** still open (confirmed at current symbol owner).
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/emergency-response.ts#respondToIncident`, lines 543–549.
- **Detail:** `const contained = actions.length >= profile.actions.length;` then
  `status: contained ? 'contained' : 'open'`. An incident escalated by
  `advanceIncidentsNight` that receives one partial playbook action drops back to
  `'open'`. The next `respondToIncident` call reads `late = incident.status === 'escalated'`
  (`:506`), so the 1.5× late surcharge is silently removed. `advanceIncidentsNight`
  still treats `'open'` as overdue, so the loss side continues, but the late-cost
  semantics and the observation status are inconsistent.
- **Fix:** preserve escalation until containment, e.g. in `respondToIncident`:
  `status: contained ? 'contained' : incident.status === 'escalated' ? 'escalated' : 'open'`.
  (No change to the late multiplier read.)
- **Positive regression:** `open` → force `escalated` via `advanceIncidentsNight` →
  apply one of several actions → assert `status === 'escalated'`, then apply another
  action and assert it is charged 1.5×.
- **Negative regression:** after the final action, assert `status === 'contained'`
  (never escalated) and that no further actions are accepted.

## F113-02 — Medium — `open_incident` needs no hazard and playbook actions stamp lasting protection

- **Status:** still open (confirmed at current symbol owner).
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`
  (`open_incident` invoke, `:29-41`); `src/farmbench/engine/emergency-response.ts#openIncident` (`:410`);
  `#applyPlaybookAssetEffect` (`:191-331`).
- **Detail:**
  1. The `open_incident` handler validates only `isIncidentKind(kind)` and calls
     `openIncident`; it never checks `state.events` for an active matching hazard or an
     armed event. An agent can therefore invent any incident at any time.
  2. `flood` `move_machinery`/`sandbag` set `floodSafe`/`floodProtected` and
     `floodProtectedThroughDay = day+1` on **every** machine/structure when `assetIds`
     is omitted (`:287-329`), and the flags are never cleared when the window expires.
     `floodProtectionActive` (`infrastructure-assets.ts:707`) does gate actual damage by
     the window, but `floodSafe:true`/`floodProtected:true` remain in persisted state and
     are projected as permanent (e.g. `_elysia/.../observation.ts:7525-7531`,
     `protocol.ts:5590`).
- **Fix:**
  - Add a hazard precondition to the `open_incident` handler: reject when
    `state.events` has no active event mapping to that incident kind (reuse the mapping
    in `events.ts`), returning a specific code such as `NO_ACTIVE_HAZARD`; keep an
    operator-only escape hatch if manual reporting is required.
  - Require `assetIds` or bound the default to exposed assets, and clear
    `floodSafe`/`floodProtected`/`floodProtectedThroughDay`/`floodProtectedYearIndex`
    in a Night sweep when `floodProtectionActive` is false.
- **Positive regression:** with no active flood event, `open_incident({kind:'flood'})`
  returns `NO_ACTIVE_HAZARD` and leaves state unchanged.
- **Negative regression:** with an active `flood` event, the incident opens; after the
  protection day passes with no exposure, a Night pass clears the flood flags on the
  affected assets.

## F113-03 — Low — Contained incidents are never archived

- **Status:** still open (confirmed at current symbol owner).
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/emergency-response.ts#openIncident` (`MAX_INCIDENTS`
  cap `:420`), `#advanceIncidentsNight` (`:695-815`), `#incidentAlerts` (`:830`).
- **Detail:** No path removes, retires or compacts a `contained` incident.
  `extendedSystems.incidents` grows until the 12-record cap blocks all new incidents
  with `RECORD_CAP_EXCEEDED`; `incidentContainmentRate` keeps the historical denominator
  forever. Auto-opened incidents silently fail to open once the cap is reached
  (`events.ts:1129 continue`).
- **Fix:** add bounded archival in `advanceIncidentsNight` (e.g. drop the oldest
  `contained` records beyond a published retention count, and/or count only open
  incidents in the cap). If lifetime containment rate is intended, keep a separate
  counter and denominator.
- **Positive regression:** open and fully contain 12 incidents, then open a 13th and
  assert it succeeds (or returns the documented archival result).
- **Negative regression:** open and escalated incidents are never dropped by the
  archival pass; a contained record older than retention is removed.

## F113-04 — Low — Response deadline drifts with the response day

- **Status:** still open (confirmed at current symbol owner).
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/emergency-response.ts#respondToIncident`, line 601.
- **Detail:** the payload sets `deadlineDay: clock.day + profile.deadlineDays`. The
  authoritative deadline is `openedYearIndex*365 + openedDay + deadlineDays`, which is
  what `advanceIncidentsNight` (`:719-739`) and `incidentAlerts` (`:840-845`) use. A late
  response therefore reports a new, later deadline. `openIncident` (`:463`) and
  `disaster-recovery-view.ts` (`:346`) also emit only a bare day number that does not
  carry the year on a year-crossing incident.
- **Fix:** compute a shared `incidentDeadline(incident)` helper returning
  `{ deadlineYearIndex, deadlineDay }` from the opened absolute day and use it in
  `openIncident`, `respondToIncident`, `incidentAlerts` and `disasterRecoveryView`.
- **Positive regression:** open on day 5 with a 1-day deadline, respond on day 7 —
  response and alert both report day 6 (year/day), not day 8.
- **Negative regression:** the open and alert deadline are identical, and a deadline
  crossing day 365 reports year 1 day 2.

## F113-05 — Medium — Same-day, same-kind `open_incident` collides on a deterministic id

- **Status:** new (source-verified in this pass).
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/emergency-response.ts#openIncident`, lines 423–424;
  `src/farmbench/engine/state/invariants-extra.ts#assertIncidentState`, lines 2434–2455;
  `src/farmbench/runner/dispatcher.ts`, line 1660.
- **Detail:** the id is derived from
  `uniform(seed, 'events', clock.day, 'incident:'+kind, 0)` — identical for the same
  seed/day/kind. `openIncident` has no existing-id check, so a second call on the same
  day produces a duplicate id; `assertIncidentState` then throws (duplicate id), and the
  dispatcher rejects the call with `VALIDATION_ERROR / INVARIANT_VIOLATION` instead of a
  clear duplicate error. The same collision is reachable when a manual `open_incident`
  pre-empts an event auto-open of the same kind on the same day (the auto-open
  dedupe notice is only written by the auto path).
- **Fix:** append a monotonic suffix or existing-record count to the draw key (e.g.
  `incident:${kind}:${existingCount}`), or reject with a specific
  `PRECONDITION_FAILED`/`DUPLICATE_INCIDENT` when the id already exists.
- **Positive regression:** call `open_incident({kind:'animal_escape'})` twice in the same
  day — second call returns the specific duplicate code and state invariants still pass.
- **Negative regression:** opening the same kind on the next day, or a different kind
  the same day, yields a distinct id.

## F113-06 — Low — Event-linked `responseScore` is not labelled advisory

- **Status:** new (source-verified in this pass).
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/emergency-response.ts`, lines 97–124;
  `src/farmbench/engine/events.ts#scoreEventResponse`, lines 1382–1394.
- **Detail:** `scoreEventResponse` is a pure number with no ledger or state effect (see
  [05-evidence.md](05-evidence.md)). When a linked event supplies a severity the handler
  returns `{ responseScore, responseBasis: 'event' }`; only the no-severity branch returns
  `'ADVISORY_ONLY'`. An agent reading `responseBasis: 'event'` may assume the grade
  changed settlement.
- **Fix:** add an explicit `advisory: true` (or `responseBasis: 'ADVISORY_ONLY'`) to both
  branches, and document in the tool description that the score is advisory.
- **Positive regression:** response on an event-linked incident returns
  `advisory: true` and no ledger posting is created by the score.
- **Negative regression:** a no-severity response is still labelled advisory and the
  ledger length is unchanged.

## F113-07 — Low — Incident tool provider schemas are untyped and incomplete

- **Status:** new (source-verified in this pass).
- **Evidence class:** source-verified (static `exportToolSchemas` inspection; no dispatcher probe).
- **Location:** `src/farmbench/tools/registry/emergency-response.ts`, `open_incident`
  (`:23-42`) and `respond_to_incident` (`:47-76`).
- **Detail:**
  - `open_incident` has no hand-written schema; `fallbackInputSchema` exposes ~60 generic
    keys, `kind` as `{ "not": { "type": "null" } }`, with no `enum` of the 8 playbook
    kinds and no `required: ['kind']`.
  - `respond_to_incident` has no `required` array and no enum of playbook action ids.
- **Fix:** give `open_incident` a closed hand-written schema
  (`required: ['kind']`, `enum: Object.keys(INCIDENT_PLAYBOOKS)`), and add
  `required: ['incident_id', 'action']` plus per-kind action enums (or a description
  table) to `respond_to_incident`.
- **Positive regression:** the exported schema for `open_incident` has `kind` with the
  8-kind enum and `required`; calling without `kind` is rejected at the boundary.
- **Negative regression:** a valid playbook kind still validates and dispatches.

## F113-08 — Low — Incident response bypasses worker-safety certifications and PPE gates

- **Status:** new (source-verified in this pass).
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/emergency-response.ts#respondToIncident`
  (`:489-620`); safety authority in `src/farmbench/engine/safety.ts`.
- **Detail:** `respondToIncident` requires only cash; it does not consult
  `SAFETY_CERTIFICATIONS` / `evaluateWorkSafety` (`safety.ts`), PPE stock, a worker or
  fatigue. Hazardous playbook actions (`barn_fire` `isolate_power`/`evacuate`,
  `chemical_spill` `contain`/`clean_up`, `flood` `sandbag`) complete without any safety
  gate or safety-incident risk. The referenced `lat.md/environmental-systems.md#Worker
  safety` obligations are not integrated with emergency response.
- **Fix:** either (a) gate hazardous actions on the appropriate certification and PPE
  stock, and record a bounded safety incident/rate via `recordSafetyIncident`, or (b)
  explicitly document the deliberate omission in the playbook docs. At minimum validate
  `assetIds` against live machines/structures so unknown ids are echoed/rejected
  (`protectAssetsFromFlood` performs this validation; `respondToIncident` does not).
- **Positive regression:** a farm with no PPE/certification is refused
  `chemical_spill` cleanup with a specific code and no charge.
- **Negative regression:** a certified/PPE-equipped farm pays the normal action cost and
  the safety record is written once.

## F113-09 — Low — `lossPerDayCents` charges per deadline window, not per overdue day

- **Status:** new (source-verified in this pass).
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`,
  lines 727–739; `MAX_UNMITIGATED_LOSSES` (`:166`).
- **Detail:** the spacing test
  `now - lastLossAbsoluteDay < profile.deadlineDays` means a 2-day-deadline flood
  (`lossPerDayCents: 22,000`) charges once every 2 days, halving the per-day rate; the
  charge also stops after `MAX_UNMITIGATED_LOSSES = 4`. This matches the documentation's
  "one loss charge per missed deadline" wording, but conflicts with the field name
  `lossPerDayCents` and the stage-4 gate "an overdue day charges the published amount
  once". Only `flood` (deadline 2) and `replant_squeeze` (deadline 3) are affected.
- **Fix:** charge once per elapsed day (`now === lastLossAbsoluteDay + 1`), keep
  `incidentLossOnceKey` per day, and keep the cap only as a documented anti-runaway
  bound (or publish the cap and per-day semantics explicitly).
- **Positive regression:** a flood overdue for 3 days posts 3 loss charges (22,000 each
  at zero containment).
- **Negative regression:** replaying the same Night does not post a second charge for
  the same day.

---

## Regression summary

| Finding | Severity | Owner symbol | Fix shape |
|---|---|---|---|
| F113-01 | Medium | `respondToIncident` | preserve `escalated` status until contained |
| F113-02 | Medium | `open_incident` handler + `applyPlaybookAssetEffect` | hazard precondition; clear/expire flood flags |
| F113-03 | Low | `openIncident` / `advanceIncidentsNight` | bounded archival of contained incidents |
| F113-04 | Low | `respondToIncident` / `incidentAlerts` | shared opened-deadline helper |
| F113-05 | Medium | `openIncident` | unique id / duplicate refusal |
| F113-06 | Low | `respond_to_incident` handler | explicit advisory flag |
| F113-07 | Low | `emergencyResponseToolEntries` | hand-written schemas with `required`/`enum` |
| F113-08 | Low | `respondToIncident` | safety gate or documented omission; validate asset ids |
| F113-09 | Low | `advanceIncidentsNight` | per-day loss key / documented cap |

---

## Implementation status (2026-12-31)

All nine findings are implemented and verified against the current tree. No report
finding remains open. Verification evidence is in [verification.md](verification.md).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F113-01 | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts#respondToIncident` (already preserved escalation in the current tree; regression locked in) | `tests/unit/engine/incident-readiness-v6.test.ts` → `F113-01 escalation persistence` (pass) | Escalated incidents stay escalated after a partial response and every subsequent action keeps the 1.5× surcharge until containment. |
| F113-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` (`NO_ACTIVE_HAZARD` gate over event-backed kinds); `src/farmbench/engine/events.ts#incidentKindsForEventId` (exported); `src/farmbench/engine/emergency-response.ts#expireFloodProtection` in `advanceIncidentsNight`; `src/farmbench/tools/tool-codes.ts` (`NO_ACTIVE_HAZARD`) | `incident-readiness-v6.test.ts` → `F113-02 hazard precondition and flood flag expiry` (pass) | `open_incident` now refuses hazard-backed kinds with `NO_ACTIVE_HAZARD` when no matching active event exists. `animal_escape` and `chemical_spill` have no catalog event source and remain manual-report kinds. Expired `floodSafe`/`floodProtected` stamps are cleared at Night. |
| F113-03 | Low | Implemented and verified | `src/farmbench/engine/emergency-response.ts#MAX_RETAINED_CONTAINED_INCIDENTS`, `#archiveContainedIncidents`, `#advanceIncidentsNight`, `#incidentContainmentRate`; `ExtendedSystemsState.incidentArchive` | `incident-readiness-v6.test.ts` → `F113-03 contained incident archival` (2 tests, pass) | Contained incidents beyond 4 retained live records are archived at Night; lifetime archive counters preserve the containment denominator. Open/escalated records are never archived. |
| F113-04 | Low | Implemented and verified | `src/farmbench/engine/emergency-response.ts#incidentDeadline` (exported, already used by open/respond/alerts); `src/farmbench/engine/disaster-recovery-view.ts#disasterRecoveryView` (uses shared deadline + `deadlineYearIndex`) | `incident-readiness-v6.test.ts` → `F113-04 deadline coordinates`; `tests/unit/engine/compound-disaster-implementation.test.ts` → `incident deadline is anchored to the opening day`; `tests/unit/engine/incident-deadline.test.ts` (pass) | `disasterRecoveryView` now publishes the shared year/day deadline instead of a bare drift-prone day number. |
| F113-05 | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts#openIncident` (idempotent existing-id return; monotonic suffix on event-link collision) | `incident-readiness-v6.test.ts` → `F113-05 duplicate id resistance` (2 tests, pass); `tests/unit/engine/extreme-events-crisis-readiness.test.ts` → `F-11` (pass) | A repeated same-day same-kind manual open returns the existing record (preserves F-11 idempotence); an event auto-open colliding with an unlinked manual record draws a distinct linked id. No duplicate id can reach dispatch invariants. |
| F113-06 | Low | Implemented and verified | `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` (`advisory: true` on every response); tool description updated | `incident-readiness-v6.test.ts` → `F113-06 advisory response score` (pass) | Event-linked and no-severity responses both return `advisory: true`; `responseScore` remains purely advisory (exactly one cost ledger posting). |
| F113-07 | Low | Implemented and verified | `src/farmbench/tools/registry/emergency-response.ts`: hand-written closed `open_incident` schema (`required: ['kind']`, 8-kind enum) and `respond_to_incident` (`required: ['action']`, `anyOf` incident id, action enum) | `incident-readiness-v6.test.ts` → `F113-07 closed incident tool schemas` (pass); `emergency-response.test.ts` dispatch test updated to boundary `VALIDATION_ERROR` for unknown kind | Unknown kinds and missing required args are rejected at the tool boundary with `VALIDATION_ERROR`. |
| F113-08 | Low | Implemented and verified | `src/farmbench/engine/emergency-response.ts#respondToIncident` (validates every supplied `assetIds` against live machines/structures/fields/infrastructure assets); `lat.md/runner-scripts.md` documents the deliberate owner/contractor safety–PPE omission | `incident-readiness-v6.test.ts` → `F113-08 asset id validation` (pass) | Unknown asset ids return `UNKNOWN_ASSET` before any charge. Hazardous playbook actions are documented as owner/contractor-run and deliberately do not consume worker certifications or PPE stock. |
| F113-09 | Low | Implemented and verified | `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (per-overdue-day once-key `${kind}:${now}`, one charge per elapsed day, `MAX_UNMITIGATED_LOSSES` retained as documented anti-runaway cap); `lat.md/runner-scripts.md` updated | `incident-readiness-v6.test.ts` → `F113-09 per-overdue-day loss charge` (pass) | An overdue incident now charges `lossPerDayCents` once per overdue day (up to 4), instead of once per deadline window; replaying the same Night heals without a second charge. |
