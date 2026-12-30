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
