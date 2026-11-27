# Stage 12: Preventive, diagnostic and reproductive economics — Veterinarian

Verdict: **Partially functional** (source-only). Scope: the single paid `vet` specialist ("Veterinarian").

`CARE_TASK_SPECS.vaccinate.costCents = 5000` (`care.ts:77-83`) while `HEALTH_TASKS.vaccinate.costCents = 2500` (`herd-health-programme.ts:22-29`); preg_check 1800, lameness_score 900, fec 1200, scc 800 (`:30-53`); sync protocols 26000–38000 and embryo transfer 250000 (`advanced-reproduction.ts:44-65`). `call_vet` 8000 with `veterinary` account (`registry-livestock-husbandry.ts:950-976`), pregnancy_check 1500 (`:670-679`), euthanasia 15000 + 2500/head (`registry/animal-care.ts:1431-1451`).



## Evidence matrix

| Claim | Source symbol / line | Evidence class |
|---|---|---|
| Published specialist profiles (fee/lag/accuracy/bias/conflict) | `src/farmbench/engine/consultation.ts#SPECIALISTS (30-79)` | source-verified |
| Topic routing; out-of-scope rejected | `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS (153-162); #requestConsultation (311-326)` | source-verified |
| Caps 24 total / 6 per specialist per year; brief ≥ 12 chars | `src/farmbench/engine/consultation.ts#MAX_CONSULTATIONS (90), #MAX_CONSULTS_PER_SPECIALIST (96), #MIN_BRIEF_CHARS (98); gates (341-388)` | source-verified |
| briefQuality = clamp(0.6 + len/200, 0.5, 1) | `src/farmbench/engine/consultation.ts#requestConsultation (423)` | source-verified |
| Fee posted once to professional_fees / cash | `src/farmbench/engine/consultation.ts#requestConsultation (441-465); src/farmbench/engine/ledger.ts#postLedgerEntry (141-196)` | source-verified |
| Reply lag via addInfoDays; horizon guard | `src/farmbench/engine/consultation.ts#requestConsultation (404-420)` | source-verified |
| Reply resolution on consult.reliability; confidence/suggestion | `src/farmbench/engine/consultation.ts#advanceConsultationNight (516-669)` | source-verified |
| Bounded suggestion set | `src/farmbench/engine/consultation.ts#CONSULT_SUGGESTIONS (164-173)` | source-verified |
| Night caller wired | `src/farmbench/engine/finance-system.ts:145` | source-verified |
| CONSULT_REPLY_READY notice | `src/farmbench/engine/consultation.ts#advanceConsultationNight (630-640)` | source-verified |
| Alerts wired into observation | `src/farmbench/engine/consultation.ts#consultationAlerts (1215-1291); src/farmbench/engine/observe-views.ts:2888` | source-verified |
| Standing read/written from persisted state | `src/farmbench/engine/reputation.ts#COUNTERPARTY (18-42), #adjustReputation (199-242)` | source-verified |
| Consultation seam invariant | `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState (1266-1330)` | source-verified |
| Tick invariant pass | `src/farmbench/engine/tick.ts#runTick (70-104)` | source-verified |
| Single registry entry; alias resolves to it | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries (34-305), #CONSULTATION_TOOL_ALIASES (29-31); src/farmbench/tools/registry.ts#findTool (673-676)` | source-verified |

## Complete trace

| Layer | Current-source trace |
|---|---|
| Public tool / schema | `manage_consultation` (`domain:"observe"`, `action:"manage_consultation"`, phase `M/A/E`) at `src/farmbench/tools/registry/consultation.ts:34-305`; declared schema admits `action|verb`, `specialistId|specialist_id`, `topic|subject`, `brief|question`, `id|requestId|requestKey|key|consultationId` (`:42-135`). |
| Registration / availability | Single entry; `request_consultation` is an alias resolved by `findTool` (`src/farmbench/tools/registry.ts#CONSULTATION_TOOL_ALIASES:29-31`, `#findTool:673-676`) and is not a separate `exportToolSchemas` row (`:801-860`). |
| Substance detail | `CARE_TASK_SPECS.vaccinate.costCents = 5000` (`care.ts:77-83`) while `HEALTH_TASKS.vaccinate.costCents = 2500` (`herd-health-programme.ts:22-29`); preg_check 1800, lameness_score 900, fec 1200, scc 800 (`:30-53`); sync protocols 26000–38000 and embryo transfer 250000 (`advanced-reproduction.ts:44-65`). `call_vet` 8000 with `veterinary` account (`registry-livestock-husbandry.ts:950-976`), pregnancy_check 1500 (`:670-679`), euthanasia 15000 + 2500/head (`registry/animal-care.ts:1431-1451`). |
| Handler / engine mutation | `requestConsultation` (`src/farmbench/engine/consultation.ts:295-503`) validates topic/brief/caps/cash, posts the fee and writes a `ConsultationRecord`; `advanceConsultationNight` (`:516-669`) resolves the reply. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts:145` calls `advanceConsultationNight` inside the ` finance` Night system, which `runTick` runs in canonical order (`src/farmbench/engine/tick.ts:70-104`). |
| Persisted state / invariants | `state.extendedSystems.consultations.requests`, `state.ledger`, `state.finance.cashCents`, `state.reputation`, plus derived `programsState.applications` / `contractReview`; `assertConsultationState` at `src/farmbench/engine/state/invariants-extra.ts:1266-1330`. |
| Observation / alert | `consultationAlerts` (`consultation.ts:1215-1291`) is spread into observation at `src/farmbench/engine/observe-views.ts:2888`; `CONSULT_REPLY_READY` notice at `consultation.ts:630-640`; status action at `registry/consultation.ts:184-236`. |
| Ledger / NAV settlement | `postLedgerEntry` (`src/farmbench/engine/ledger.ts:141-196`) debits `professional_fees` and credits `cash` once at request time; `scoreFarmRun` (`src/farmbench/engine/scoring.ts:968-998`) derives NAV from ledger cash. |

## Findings touching this stage

None specific to this stage.

## Regression expectation (source-derived, not probed)

- Positive: a correctly-formed call with the documented service/specialist, real field/herd, adequate capacity/cash and a valid enabling path is structurally routed to the named handler and mutation in the trace above.
- Negative: the guard paths named in the trace reject with the cited codes before any money or field state moves. Neither outcome was executed in this audit.
