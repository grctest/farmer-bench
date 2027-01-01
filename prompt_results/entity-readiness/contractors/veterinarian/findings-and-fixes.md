# Findings and fixes — Veterinarian specialist

Re-derived from current source on **2026-12-28** for
`prompts/plan-prompt/contractors-10-veterinarian.md`.
All findings are **source-verified**; none is a runtime-probe result.
Findings are prefixed `VETR-` so they do not collide with the existing
`VET-01..VET-08` regression test labels in
`tests/unit/entity-readiness/contractors-veterinarian.test.ts`.

## Summary

| ID | Severity | Area | Finding |
|---|---|---|---|
| VETR-01 | High | `call_vet` guard | `REPORTABLE_DISEASE_HOLD` is an unregistered result code |
| VETR-02 | High | preventive diagnostics | `CERT_REQUIRED` and `TASK_NOT_DUE` are unregistered result codes |
| VETR-03 | Medium | observation/next tool | health consult always points to `call_vet` |
| VETR-04 | Medium | herd observability | `get_herd_status` omits disease/quarantine |
| VETR-05 | Medium | procedure semantics | `husbandry_task action=vet` duplicates `call_vet` without script or disease clearing |
| VETR-06 | Low | catalogue naming | documented `cosynch` does not match `co_synch` |
| VETR-07 | Low | pricing docs | 25,000¢ vet consult fee is standing-scaled without notice |
| VETR-08 | Low | discoverability | `manage_livestock` description omits vet procedures; `issue_vet_script` fee undocumented |

---

## VETR-01 — High — Unregistered `REPORTABLE_DISEASE_HOLD` on the `call_vet` guard path

- **Where:** `src/farmbench/engine/livestock/call-vet.ts:56`
  (`callVetLivestock`), `src/farmbench/tools/tool-codes.ts`,
  `src/farmbench/runner/dispatcher.ts:1615`.
- **Evidence (source-verified):** When a herd has a reportable pathogen and a
  `vet_visit` script, `callVetLivestock` returns
  `{ code: 'REPORTABLE_DISEASE_HOLD', data: { enablingTool: 'manage_livestock action=report_disease' } }`
  without charging a fee. `isKnownToolCode('REPORTABLE_DISEASE_HOLD')` is false
  (literal appears nowhere in `tool-codes.ts` or `core/errors.ts`). The
  dispatcher therefore wraps the result as `HARNESS_ERROR`, sets `harness: true`
  and records a harness fault. The documented safe refusal and its enabling
  tool are lost.
- **Impact:** A correct guard path on a reportable-disease herd becomes a
  harness fault, contaminating attempt classification and hiding the
  `report_disease` recovery path.
- **Fix:** Add `'REPORTABLE_DISEASE_HOLD'` to `TOOL_RESULT_CODES`
  (`src/farmbench/tools/tool-codes.ts`) and to the domain-rejection list that
  makes it classify as `rejected`, and document it in
  `lat.md/error-model.md#Tool result codes`. Alternatively return the already
  registered `REGULATORY_BLOCK` or `PRECONDITION_FAILED` while preserving the
  `enablingTool`.
- **Positive regression:** Seed a herd with a reportable disease
  (e.g. `high_path_ai`), call `issue_vet_script` then
  `manage_livestock action=call_vet`. Assert code is
  `REPORTABLE_DISEASE_HOLD` (not `HARNESS_ERROR`), `enablingTool` is
  `manage_livestock action=report_disease`, cash and ledger are unchanged,
  and a dispatched call records no harness fault.
- **Negative regression:** A non-reportable disease with a live `vet_visit`
  script still returns `OK`, adds +10 health (clamped 100), clears disease and
  quarantine, and posts 8,000¢ × vet-standing multiplier once.

---

## VETR-02 — High — Unregistered `CERT_REQUIRED` and `TASK_NOT_DUE` on `run_herd_diagnostic` guard paths

- **Where:** `src/farmbench/engine/herd-health-programme.ts:246`
  (`CERT_REQUIRED`), `:269` (`TASK_NOT_DUE`), consumed by
  `runHealthDiagnostic` → `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`
  (`run_herd_diagnostic`), rejected at
  `src/farmbench/runner/dispatcher.ts:1615`.
- **Evidence (source-verified):** Both codes are emitted by ordinary guard
  paths: a named hired worker lacking `vet_assistant` running a `vaccinate` or
  `preg_check` diagnostic returns `CERT_REQUIRED`; calling a scheduled
  diagnostic before its due date without `allowEarly` returns `TASK_NOT_DUE`
  with `nextDueDay`/`nextDueYearIndex`. Neither literal is registered in
  `tool-codes.ts` or `core/errors.ts`.
- **Impact:** Normal preventive-health refusals (wrong credential, early
  diagnostic) become harness faults instead of clean rejections, and the
  returned next-due information is discarded by the dispatcher envelope.
- **Fix:** Register `'CERT_REQUIRED'` and `'TASK_NOT_DUE'` in
  `TOOL_RESULT_CODES` and the domain-rejection set, and add them to the error
  model docs. Or map them onto existing `NOT_CERTIFIED` and
  `PRECONDITION_FAILED` while preserving the `nextDue*` data.
- **Positive regression:** (a) Hire a worker without `vet_assistant`, call
  `run_herd_diagnostic {kind:'vaccinate', operatorId}` and assert
  `CERT_REQUIRED` with no ledger posting; (b) call an un-due scheduled task and
  assert `TASK_NOT_DUE` with `nextDueDay`, no ledger posting, and a dispatched
  envelope of `rejected`, not `HARNESS_ERROR`.
- **Negative regression:** An owner-run due diagnostic returns `OK`, charges
  the published cost to `veterinary`, records the result and notice, and
  preserves invariants.

---

## VETR-03 — Medium — Health consult replies always point the agent to `call_vet`

- **Where:** `src/farmbench/engine/consultation.ts#consultEnablingTool`
  (health branch at ~line 1354), consumed by
  `consultationAlerts` (`:1605`) and
  `consultationToolEntries` (`manage_consultation` status).
- **Evidence (source-verified):** `consultEnablingTool` returns
  `'manage_livestock action=call_vet'` whenever `request.topic === 'health'`,
  before looking at `request.suggestion`. A low-confidence vet reply produces
  `suggestion: 'seek_second_opinion'`, yet the alert and status publish
  `enablingTool: 'manage_livestock action=call_vet'`. The same happens for
  `investigate` and `no_action`. The generic branch (crop/others) correctly
  maps `seek_second_opinion` to
  `manage_consultation action=resolve_second_opinion`.
- **Impact:** An agent following the published next tool for a low-confidence
  vet reply is steered to a paid procedure rather than the documented
  second-opinion recovery path; `investigate`/`no_action` are also misreported.
- **Fix:** Branch the health branch on `request.suggestion` (mirroring the
  generic and nutrition mapping): `undefined` → `manage_consultation action=status`,
  `treat` → `manage_livestock action=call_vet`, `change_plan` →
  `schedule_health_programme`, `investigate` → `get_herd_health_status`,
  `seek_second_opinion` → `manage_consultation action=resolve_second_opinion`,
  `no_action` → `none`.
- **Positive regression:** Force a vet reply with confidence < 0.6 and assert
  `consultationAlerts` and `manage_consultation status` both publish
  `enablingTool: 'manage_consultation action=resolve_second_opinion'`.
- **Negative regression:** A `treat` vet reply still publishes
  `manage_livestock action=call_vet`; a `no_action` reply publishes `none`.

---

## VETR-04 — Medium — `get_herd_status` hides the disease/quarantine state the vet acts on

- **Where:** `src/farmbench/tools/registry/foundation.ts#herdStatus`,
  compared with `src/farmbench/engine/observe-views.ts` `herdCare` disease block
  and `src/farmbench/engine/observe-alerts.ts` active-disease alert.
- **Evidence (source-verified):** The active-disease observation alert says
  `${herd.id} has active disease or critical health; call get_herd_status and
  treat to avoid attrition` with `enablingTool: 'get_herd_status'`, but the
  `get_herd_status` projection in `herdStatus` publishes `healthPct`,
  `standstill` (arrival), `withdrawal` and care status but no `disease` or
  `quarantine` field. The disease state only appears through
  `buildObservation`'s `herdCare` slice (and raw `manage_livestock action=inspect`).
- **Impact:** The canonical herd read cannot confirm the pathogen, severity,
  quarantine flag or days remaining that `call_vet` clears, making the
  best/worst-time decision and post-treatment verification weaker.
- **Fix:** Add a `disease`/`outbreak` projection to `herdStatus` from
  `herd.disease` (pathogen, severity, daysRemaining, quarantined,
  withinHerdPrevalencePct), and name `manage_livestock action=call_vet` (after
  `issue_vet_script`) in the disease alert's recovery path.
- **Positive regression:** A herd with a persisted disease returns
  `disease.quarantined === true`, `pathogen`, `severity` and `daysRemaining`
  from `get_herd_status`.
- **Negative regression:** A healthy herd's `get_herd_status` carries no
  `disease` key and does not fabricate one.

---

## VETR-05 — Medium — `husbandry_task action=vet` is an unscriped duplicate vet visit

- **Where:** `src/farmbench/engine/care.ts#CARE_TASK_SPECS.vet`
  (15,000¢, 2 h, +5 health), dispatched by
  `src/farmbench/tools/registry/animal-care.ts#animalCareEntries`
  (`husbandry_task`).
- **Evidence (source-verified):** `husbandry_task action=vet` charges 15,000¢
  (plus any bound wage), adds +5 health via `recordCareTask`, and does not
  require a `vet_visit` script or clear `herd.disease`. `call_vet` requires a
  script (8,000¢), charges about 8,000¢, adds +10 health and clears
  disease/quarantine. The `husbandry_task` description labels the action "vet".
- **Impact:** Two differently priced and differently powered "vet" products
  can confuse an agent; a 15,000¢ "vet visit" leaves a diseased/quarantined
  herd quarantined. This is not money-minting (both charge), but it weakens
  the published vet procedure contract.
- **Fix:** Either route `husbandry_task action=vet` through the script gate and
  the `callVetLivestock` contract, or rename it (e.g. `vet_check`) and document
  clearly that it is routine care that does not diagnose, clear disease or
  replace `call_vet`.
- **Positive regression:** With a diseased herd and no script,
  `husbandry_task action=vet` either returns `VET_SCRIPT_REQUIRED` (if routed to
  `call_vet`) or its documented routine outcome without altering
  `disease`/`quarantine`.
- **Negative regression:** With a script, `manage_livestock action=call_vet`
  remains the only action that clears disease and applies +10 health.

---

## VETR-06 — Low — `cosynch` is not a valid `SYNC_PROTOCOLS` id

- **Where:** `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS`
  key `co_synch`; `src/farmbench/tools/registry/advanced-reproduction.ts`
  description says `cosynch`; `lat.md/livestock-systems.md#Advanced reproduction`
  also says `cosynch`.
- **Evidence (source-verified):** `isSyncProtocolId` does
  `Object.hasOwn(SYNC_PROTOCOLS, value)`; calling
  `schedule_sync_protocol {protocolId:'cosynch'}` returns `UNKNOWN_PRODUCT`.
- **Impact:** An agent following the published documentation cannot book the
  38,000¢ 7-day protocol by its advertised name.
- **Fix:** Rename the key to `cosynch` with a legacy `co_synch` alias accepted
  in `isSyncProtocolId`/`scheduleSyncProtocol`, or change both the tool
  description and `lat.md` to `co_synch`.
- **Positive regression:** `schedule_sync_protocol` accepts the documented
  `cosynch` id and charges 38,000¢.
- **Negative regression:** an unknown id still returns `UNKNOWN_PRODUCT`.

---

## VETR-07 — Low — 25,000¢ vet consult fee is standing-scaled without notice

- **Where:** `src/farmbench/engine/consultation.ts#requestConsultation` applies
  `reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet))`
  to `SPECIALISTS.vet.costCents`; `manage_consultation` description and
  `lat.md/information-programs.md#Professional consultations` publish only the
  base fee.
- **Evidence (source-verified):** At neutral standing the charge is 25,000¢;
  at score 0 it is 26,250¢ and at score 100 it is 23,750¢. `manage_consultation
  action=status` includes both `specialists[].costCents = 25000` and
  `vetStanding.price`, but nothing in the tool description or docs explains
  that the charge differs from the catalogue fee.
- **Impact:** Agent budgeting and the prompt's "fixed 25,000¢ fee" claim can
  disagree by up to 5% depending on persisted vet standing.
- **Fix:** Document the standing multiplier beside the catalogue fee (and in
  `lat.md`), or remove the multiplier if the fee is intended to be fixed.
- **Positive regression:** `manage_consultation status` publishes the base fee
  and the resolved `vetStanding.price`/effective charge; `request` at neutral
  standing charges exactly 25,000¢.
- **Negative regression:** no caller-supplied reputation argument changes the
  charged fee.

---

## VETR-08 — Low — Vet procedures are absent from the `manage_livestock` description and the script fee is undocumented

- **Where:** `src/farmbench/tools/livestock/livestock.ts:131`
  (`manage_livestock` description),
  `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`,
  `lat.md/livestock-systems.md#Routine procedures` (no mention of
  `issue_vet_script` or its 8,000¢ fee).
- **Evidence (source-verified):** `MANAGE_LIVESTOCK_ACTIONS` contains
  `call_vet`, `pregnancy_check`, `assist_birth` (and the handler table accepts
  them), but the `manage_livestock` description enumerates actions and omits
  those three; `MANAGE_LIVESTOCK_ACTIONS` has no production consumer outside
  tests. `issue_vet_script` charges `VET_VISIT_FEE_CENTS` (8,000¢) yet the
  current `lat.md` routine-procedures section never states that fee or the
  script step.
- **Impact:** An agent discovering actions from the primary tool description
  will not find the vet procedures; the real cost of `call_vet` is
  16,000¢ at neutral standing (8,000¢ script + 8,000¢ visit).
- **Fix:** Add `call_vet`, `pregnancy_check` and `assist_birth` to the
  `manage_livestock` description (or expose them as a schema enum from
  `MANAGE_LIVESTOCK_ACTIONS`), and document `issue_vet_script`, its 8,000¢ fee,
  7-day validity and the combined cost path.
- **Positive regression:** The exported `manage_livestock` schema/description
  enumerates `call_vet`, `pregnancy_check` and `assist_birth`.
- **Negative regression:** `lat.md` documents the script fee and that
  `call_vet` refuses without a script.

---

## Non-findings / resolved prior caveats

- **S-02:** `cancelConsultation` reverses the +1 vet standing from booking
  with `-1` for `vet`. Source-verified resolved.
- **VET-05/VET-06 (prior labels):** the dedicated
  `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` exists and is
  wired through `HUSBANDRY_ACTION_HANDLERS.call_vet`; no duplicate private
  implementation exists. Resolved.
- **S-03 / S-04 as described in the prompt note:** current source emits ready
  advice alerts for resolved replies (`consultationAlerts`) and logs a
  `CONSULTATION_CANCELLED` notice plus a `losses` debit on a post-arrival
  cancellation forfeiture. Not reproduced in source.

---

## Implementation status

Implemented and verified against the current `src/`, `lat.md/` and test tree on
**2026-12-31**. Every finding is **Implemented and verified**; no item is
blocked.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| VETR-01 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES` include `REPORTABLE_DISEASE_HOLD`) | `tests/unit/entity-readiness/contractors-veterinarian.test.ts` → "VETR-01: reportable disease call_vet returns registered REPORTABLE_DISEASE_HOLD" (code `REPORTABLE_DISEASE_HOLD`, `isKnownToolCode` true, no ledger/cash change); `tests/unit/agent-readiness-v6-preventive-herd-health-farmer.test.ts` "TASK_NOT_DUE and CERT_REQUIRED are known and never harness faults" |
| VETR-02 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`CERT_REQUIRED`, `TASK_NOT_DUE` registered in both `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES`) | `tests/unit/agent-readiness-v6-preventive-herd-health-farmer.test.ts` (`TASK_NOT_DUE` repeat diagnostic and `CERT_REQUIRED` uncertified worker, no harness fault) — 29 pass |
| VETR-03 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#consultEnablingTool` health branch now maps each suggestion: `undefined → status`, `treat → call_vet`, `change_plan → schedule_health_programme`, `investigate → get_herd_health_status`, `seek_second_opinion → request` (vet has no second-opinion consumer, F111-09), `no_action → none` | `contractors-veterinarian.test.ts` → "VETR-03: health replies route each suggestion to its real next tool"; `consultation.test.ts` and `consultation-budget-scope.test.ts` (19 pass) |
| VETR-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#herdStatus` adds a `disease` projection (pathogen, severity, daysRemaining, quarantined, optional prevalence/control-zone fields); `src/farmbench/engine/observe-alerts.ts` active-disease alert names `issue_vet_script` + `call_vet` / `treat` | `contractors-veterinarian.test.ts` → "VETR-04: get_herd_status publishes disease and quarantine; healthy herds omit disease" |
| VETR-05 | Medium | Implemented and verified | `src/farmbench/engine/care.ts#CARE_TASK_SPECS.vet` label and `src/farmbench/tools/registry/animal-care.ts` `husbandry_task` description now state the task is routine supportive care that does not diagnose, clear disease/quarantine or replace the scripted `call_vet` procedure | `contractors-veterinarian.test.ts` → "VETR-05: routine husbandry_task vet does not clear disease or quarantine"; `people-animals-labour-livestock.test.ts` vet-care test passes |
| VETR-06 | Low | Implemented and verified | `src/farmbench/engine/advanced-reproduction.ts` accepts `cosynch` as an alias for `co_synch` (`SYNC_PROTOCOL_ALIASES`, `normalizeSyncProtocolId`, `isSyncProtocolId`); tool description and `lat.md` match | `tests/unit/engine/advanced-reproduction.test.ts` → "cosynch alias is accepted and the status tool publishes the protocol catalogue" (17 pass) |
| VETR-07 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#consultationFeeCents` prices standing-scaled vet/nutritionist fees; `manage_consultation` description and `lat.md/information-programs.md#Professional consultations` document the 0.95–1.05 standing scaling; `status` publishes base `costCents` and effective `feeCents` | `contractors-veterinarian.test.ts` → "VETR-07: status publishes the standing-scaled effective vet fee" (25000 base / 23750 at standing 100) |
| VETR-08 | Low | Implemented and verified | `src/farmbench/tools/livestock/livestock.ts` description publishes the full registered action list (including `call_vet`, `pregnancy_check`, `assist_birth`); `lat.md/livestock-systems.md#Routine procedures` documents `issue_vet_script`, the 8000¢ fee, 7-day validity and the 16000¢ full-cycle cost | `contractors-veterinarian.test.ts` → "VETR-08: manage_livestock exposes the vet actions in its schema"; `lat check` shows no new broken links from the edited section |

### Stale test repairs

- `tests/unit/entity-readiness/contractors-veterinarian.test.ts`:
  - Updated the pending-consult alert assertion to the current
    `manage_consultation action=status` enabling tool.
  - Updated the resolved-consult assertion to expect a `replyState: 'ready'`
    advice alert (the old zero-alert expectation contradicted current source).
  - Updated the test disease seed to a non-reportable pathogen (`mastitis`) so
    the VETR-01 reportable guard does not fire on routine procedure tests, and
    bounded the "long brief" seed under `MAX_BRIEF_CHARS = 4000`.
- No test was deleted.

### Intentional behavior changes

- `consultEnablingTool` no longer advertises `manage_livestock action=call_vet`
  for every health reply; pending consults point at `status` and each resolved
  suggestion points at its real recovery tool.
- `get_herd_status` now includes a `disease` object only when `herd.disease` is
  persisted (healthy herds carry no `disease` key).
- The active-disease observation alert now names the scripted vet path
  (`issue_vet_script` + `call_vet`) as well as `treat`.
