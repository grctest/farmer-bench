# Findings and fixes

Severity-ranked findings for `prompts/extra-prompts/information/06-paid-consultation-farmer.md`.
Every finding cites either a file/symbol with its live-caller chain or a fixed-seed `--seed 1`
dispatcher probe.

## F1 — HIGH — Reply latency is one night longer than the published `lagDays`

- **Contract:** `lat.md/information-programs.md#Professional consultations` and
  `SPECIALISTS.lagDays` (vet 2, agronomist 3, nutritionist 2, accountant 5, lawyer 6,
  union_rep 1).
- **Evidence (`--seed 1` dispatcher probe):** vet request on day 1 publishes
  `arrivalDay: 3`; the pending alert says `reply day 3`; at day 3 morning the record is
  still unresolved (`suggestion: undefined`); it resolves at day 4 morning
  (`suggestion: change_plan`, confidence 0.723). Engine-level `endPhase` loop reproduced
  day 4 morning.
- **Root cause:** `advanceConsultationNight` (`src/farmbench/engine/consultation.ts:629`)
  compares `now = clock.yearIndex * 365 + clock.day` to
  `arrivalYearIndex * 365 + arrivalDay`. The Night system runs with the day that is
  *ending* (`finance-system.ts:138`, `phase-advance.ts#advanceInteractivePhase`), so the
  earliest resolving Night is the Night of `arrivalDay` and delivery surfaces the next
  morning.
- **Fix:** in `advanceConsultationNight`, resolve when
  `clock.yearIndex * 365 + clock.day + 1 >= request.arrivalYearIndex * 365 + request.arrivalDay`.
  Add a regression test asserting a request on day `D` with lag `L` is readable on day
  `D + L` morning.

## F2 — MEDIUM — `consultEnablingTool` sends non-crop replies to crop tools

- **Evidence (`--seed 1` dispatcher probe):** resolved alerts show lawyer (contract)
  `change_plan` → `enablingTool: "record_crop_plan"` and union_rep (labour) `change_plan`
  → `enablingTool: "record_crop_plan"`. (`record_crop_plan` is registered in
  `tools/registry/field-work.ts:1955`, a crop-plan tool.)
- **Root cause:** `consultEnablingTool` (`src/farmbench/engine/consultation.ts:1353`)
  special-cases only `health` and `nutrition`; its fallthrough maps
  `treat→spray_field`, `change_plan→record_crop_plan`, `investigate→scout_field` for every
  other topic.
- **Fix:** add explicit per-topic branches for `contract`, `finance` and `labour`
  (or return `manage_consultation action=status` when no topic-specific tool exists).
  Add a coverage test that every `SPECIALIST_TOPICS` mapping yields a same-domain tool.

## F3 — MEDIUM — Observation does not surface specialists, fees, scopes or the request tool

- **Evidence (`--seed 1`):** `buildObservation` on day 1 has no consultation roster,
  no fee/lag/topic data and no `manage_consultation` mention; the `info` slice is absent
  and covers advice/subscriptions only. Only after the first booking does the observation
  gain `consult:*` alerts (`enablingTool: "manage_livestock action=call_vet"`).
- **Root cause:** `observe-views.ts:7624` only spreads `consultationAlerts`; `observe.ts`
  never imports the consultation roster. The roster is only returned by
  `manage_consultation action=status` (`tools/registry/consultation.ts:215-280`).
- **Fix:** add a compact consultation block to `buildObservationTail` (or extend
  `Observation.info`) publishing `specialists`, `requestsUsed/Max`,
  `perSpecialistUsed/maxPerSpecialist` and `enablingTool: 'manage_consultation'`.

## F4 — MEDIUM — No year-level consultation evidence; the scripted reference year never books one

- **Evidence (source-verified):** `rg -n "consult" src/farmbench/runner/ scripts/` returns
  no live consultation use; `runner/scripted.ts`, `runner/scripted-day-loop.ts` and
  `scripts/reference-year-common.ts` never call `manage_consultation`. `scoring.ts`,
  `validity-evidence.ts` and attempt manifests have no consultation section.
  Records are trimmed by `pruneResolvedForRetention` to `MAX_CONSULTATIONS` (24).
- **Impact:** a fixed-seed 365-day run produces no auditable evidence of fees, latency,
  scope or cap usage; only the retained state list exists inside a session.
- **Fix:** emit a consultation summary in the attempt manifest / validity evidence
  (`requests`, `resolved`, `feesCents`, `perSpecialist`, `capRejections`, `lateReplies`),
  and add a consultation step to the reference driver so the published year exercises it.

## F5 — LOW — Request rejections drop the engine reason

- **Evidence (`--seed 1`):** out-of-scope `vet` + `finance` → `VALIDATION_ERROR` with
  `data: {specialistId:'vet'}`; the engine's `{field:'topic', reason:'topic outside
  specialist scope', topic}` is discarded. The same wrapper drops data for
  `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONSULT` and `UNKNOWN_SPECIALIST`.
- **Root cause:** `src/farmbench/tools/registry/consultation.ts:208` returns
  `data: { specialistId }` instead of merging `result.data`.
- **Fix:** return `data: { specialistId, ...(result.data ?? {}) }` (and same for the
  `consult_union_rep` rejection branch), so an agent can distinguish cap vs scope vs
  duplicate and see the allowed topics.

## F6 — LOW — `verifiedProjectionDocumentKeys` is published but has no live caller

- **Evidence (source-verified):** `src/farmbench/engine/consultation.ts:1871` is
  referenced only by tests (`tests/unit/contractfixes-consultation.test.ts`,
  `tests/unit/entity-readiness/contractors-accountant.test.ts`). The live lender gate uses
  `resolveProjectionArtifact` instead (`src/farmbench/tools/registry/finance-credit.ts:802`).
- **Fix:** either delete the helper (and its tests) or have the lender readout use it so
  the published function has a production caller.

## What works (verified)

- Fee debit is a real cash/ledger outlay (`107,000c` across six bookings, ledger balanced)
  — `consultation.ts#requestConsultation` + `postLedgerEntry`.
- Scope, closed suggestion vocabulary, confidence bounds, conflict disclosure,
  `seek_second_opinion` conversion and the per-specialist cap (6/year, 7th rejected) are
  enforced and observable.
- `advanceConsultationNight` is wired to the live Night finance system
  (`finance-system.ts:182`), and `assertConsultationState` enforces the same caps.
- Both `manage_consultation` and the `request_consultation` / `consult_union_rep` routes
  are provider-visible and callable from a `--seed 1` run.

---

## Implementation status

Implemented and verified on 2026-12-30 against the current tree. Every finding below is
closed by a root-cause code change plus a regression test run through the engine or the
public dispatcher.

### F1 — HIGH — Reply latency was one night longer than `lagDays` — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/consultation.ts#advanceConsultationNight`.
  The Night system runs on the day that is ending, so it now resolves when the
  *delivery morning* (`clock.day + 1`) reaches `arrivalDay`. A reply promised for day D
  (`arrivalDay: D`) is readable on day D morning after exactly `lagDays` nights.
  Late replies (delivered after `arrivalDay`) are counted in a persisted
  `lateReplies` counter on the consultation seam.
- **Tests:** `tests/unit/engine/consultation.test.ts` (updated to the corrected contract:
  the night of `arrivalDay - 2` stays pending, the night of `arrivalDay - 1` resolves);
  `tests/unit/engine/consultation-paid-readiness.test.ts` F1 (vet day-1 `arrivalDay: 3`
  resolves on day 3 morning).
- **Probe:** `--seed 1` dispatcher probe: booking `vet` on day 1 returns
  `arrivalDay: 3`, and `consultationsFor` at day 3 morning shows
  `suggestion: change_plan` (previously `undefined` until day 4).
- **Intentional behavior change:** a reply is now readable on the promised `arrivalDay`
  morning rather than the following morning.

### F2 — MEDIUM — `consultEnablingTool` sent non-crop replies to crop tools — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/consultation.ts#consultEnablingTool`.
  Added explicit per-topic branches: `contract` → `get_contract_terms` /
  `get_contract_settlement`, `finance` → `get_finance` / `get_tax_status`,
  `labour` → `pay_payroll` / `get_labour_compliance_status`; crop keeps
  `spray_field` / `record_crop_plan` / `scout_field`; universal
  `seek_second_opinion` → `manage_consultation action=resolve_second_opinion` and
  `no_action` → `none`.
- **Tests:** `tests/unit/engine/consultation-paid-readiness.test.ts` F2 iterates every
  `CONSULT_TOPICS` × `CONSULT_SUGGESTIONS` pair, asserts the named tool is registered
  and asserts no non-crop topic ever names a crop tool.
- **Probe:** a `union_rep` `change_plan` record now yields `pay_payroll` (was
  `record_crop_plan`).

### F3 — MEDIUM — Observation did not surface specialists, fees, scopes or the request tool — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/consultation.ts#consultationObservation`
  (new compact block: `specialists[{id,label,costCents,lagDays,topics}]`,
  `requestsUsed`, `requestsMax`, `perSpecialistUsed`, `maxPerSpecialist`,
  `enablingTool: 'manage_consultation'`); `src/farmbench/engine/observe.ts`
  (`Observation.consultations` populated by `buildObservation`).
- **Tests:** `tests/unit/engine/consultation-paid-readiness.test.ts` F3.
- **Probe:** `buildObservation` on day 1 now contains 6 specialists, vet
  `{costCents: 25000, lagDays: 2, topics: ["health"]}`, `requestsUsed: 0`,
  `requestsMax: 24` and `enablingTool: manage_consultation` before any booking.

### F4 — MEDIUM — No year-level consultation evidence; scripted reference never books one — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/consultation.ts#consultationEvidenceSummary`
  and `#consultationCapRejections`; `src/farmbench/season/orchestration.ts`
  (`AttemptManifest.consultations`), `src/farmbench/season/attempt.ts` (populates the
  summary from the terminal state plus transcript-derived cap rejections; cap rejections
  do not mutate state), `src/farmbench/season/manifests.ts` (field added to
  `SCORED_ATTEMPT_FIELDS` so it is sealed with the attempt).
- The summary publishes `requests`, `resolved`, `feesCents`, `perSpecialist`,
  `capRejections`, `lateReplies` and is visible through `get_season_manifest`.
- **Reference driver:** `scripts/reference-year-common.ts` now passes a prelude that
  books one paid vet consultation on day 1 so each published reference year exercises
  the consultation contract.
- **Tests:** `tests/unit/engine/consultation-paid-readiness.test.ts` F4.
- **Stale reference artifact (not regenerated, per instruction):**
  `docs/reference/scripted-year-baseline.json` records the pre-consultation terminal
  NAV/profit/hashes; `bun run reference:check` will now report drift for seeds 1-3
  because the scripted year books a 25,000c vet consult on day 1. Comparable shape,
  non-comparable terminal numbers until the reference artifact is regenerated by the
  release workflow.

### F5 — LOW — Request rejections dropped the engine reason — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry/consultation.ts` (`manage_consultation`
  request rejection branch and `consult_union_rep` rejection branch now spread
  `result.data`); `requestConsultation` cap rejections now carry
  `{cap, specialistId, used, max}`.
- **Tests:** `tests/unit/engine/consultation-paid-readiness.test.ts` F5 (out-of-scope
  rejection exposes `reason: 'topic outside specialist scope'` and `topic: 'finance'`;
  union-rep rejection exposes `specialistId`/`topic`).
- **Probe:** `--seed 1` scope rejection is now
  `VALIDATION_ERROR {"field":"topic","reason":"topic outside specialist scope","specialistId":"vet","topic":"finance"}`.

### F6 — LOW — `verifiedProjectionDocumentKeys` had no live caller — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry/finance.ts` — `get_lender_status`
  now publishes `recorded.verifiedProjectionDocuments` from
  `verifiedProjectionDocumentKeys(state)`.
- **Tests:** `tests/unit/engine/consultation-paid-readiness.test.ts` F6.
- **Note:** the projection readout remains state-derived; no caller-supplied key is
  trusted.

### Documentation

- No `lat.md` claim was made false by these changes, so no `lat.md` edit or `lat check`
  run was needed. `lat.md/information-programs.md#Professional consultations` already
  promises a reply day, and observation now surfaces the roster it describes.
