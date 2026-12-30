# Stage 3 — Best and worst time to hire: lag windows and escalation

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

The 2-day lag is real and enforced: the reply is scheduled through
`addInfoDays` and only resolved on a Night at or after the arrival date. The
main timing risk is observability: the active-disease alert points at
`get_herd_status`, which does not publish the disease/quarantine fields
(`VETR-04`); the data is visible via `get_observation`'s `herdCare` slice or a
raw herd inspect.

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Reply lag | `manage_consultation action=request` (schedule lag from `SPECIALISTS.vet.lagDays = 2`) | Phase `M/A/E`; no prerequisite | `requestConsultation` computes `arrival = addInfoDays({clock.yearIndex, clock.day}, 2)` and rejects if `arrival.yearIndex > clock.yearIndex` | `ConsultationRecord.requestedYearIndex/Day`, `arrivalYearIndex/Day`; `assertConsultationState` checks days 1..365 | Pending alert exposes `arrivalDay`, `deadlineDay` | Fee is charged at request; no cash movement on reply | `consultation.ts#requestConsultation`, `#SPECIALISTS`; `info-state.ts#addInfoDays` | source-verified |
| Lag enforcement | Night pipeline | `runTick` → `finance-system` Night | `advanceConsultationNight` returns the record unchanged while `now < arrivalYearIndex * 365 + arrivalDay`; otherwise resolves `confidence`/`suggestion` | Suggestion only written on/after arrival; no early reply path exists in any tool | `CONSULT_REPLY_READY` notice emitted when resolved | None | `consultation.ts#advanceConsultationNight`; `finance-system.ts` finance system `night` handler | source-verified |
| End-of-horizon guard | `manage_consultation action=request` | Same handler | `arrival.yearIndex > clock.yearIndex` returns `VALIDATION_ERROR` with `field:'arrivalYearIndex'` and `reason:'reply would fall outside the 365-day run horizon'` | No record, no charge | n/a | No ledger posting | `consultation.ts#requestConsultation` | source-verified |
| Early-hire waste | `manage_consultation action=request` on a healthy herd | Health consult requires at least one livestock, not a sick one | Consult succeeds and charges 25,000 × standing; later `call_vet` refuses a healthy herd with `VALIDATION_ERROR` | `ConsultationRecord` exists; herd untouched; cash reduced | Advice alert; later `call_vet` refusal | 25,000¢ charge is not refunded for a useless consult | `consultation.ts#requestConsultation`; `engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Late diagnosis | Active-disease path | `buildObservation` / `get_herd_status` / `get_herd_health_status` (diagnostic) | Disease exists on `herd.disease`; a consult takes 2 days and still does not clear it. `call_vet` needs a script and charges 8,000¢ | `herd.disease.daysRemaining` decrements nightly in `advanceHerdDisease` | `observe-alerts.ts` active-disease alert names only `get_herd_status`; `herdCare` publishes `disease` | See stage 2 | `engine/livestock-disease.ts#advanceHerdDisease`, `#herdQuarantined`; `engine/observe-views.ts` `herdCare`; `engine/observe-alerts.ts` active-disease alert | source-verified; **VETR-04** |
| Escalation path | `manage_livestock action=call_vet` on reportable disease | Requires `vet_visit` script, refuses reportable pathogens | Returns `REPORTABLE_DISEASE_HOLD`, `enablingTool: manage_livestock action=report_disease` | No state/cash change | Intended refusal is lost to `HARNESS_ERROR` at dispatch | No ledger posting | `engine/livestock/call-vet.ts#callVetLivestock`; `runner/dispatcher.ts#invokeToolCore` | source-verified; **VETR-01** |

## Trace

1. **Lag arithmetic.** `addInfoDays` operates on a flat 365-day calendar:
   `absolute = yearIndex * 365 + day - 1 + days`. A consult booked on day D
   with lag 2 lands on day D+2 (or is refused if that would cross into
   `yearIndex + 1`, i.e. day 364/365).
2. **Enforcement point.** The only writer of `confidence`/`suggestion` is
   `advanceConsultationNight`, called from the finance system inside the Night
   tick. There is no tool that accepts a reply or a suggestion field.
3. **Best time.** The structural best time is immediately after a health drop,
   quarantine or reportable-disease alert, before `call_vet` is needed. The
   advisory reply is fresh for 90 days (`STALE_ADVICE_DAYS`).
4. **Worst time.** (a) Consulting a healthy herd: the fee is still charged,
   and `call_vet` refuses the herd. (b) Starting a consult on day 364/365: the
   request is rejected because the reply would leave the 365-day horizon.
   (c) Starting a reportable-disease case: `call_vet` can never clear it; the
   report/depopulation path is the only route (and currently faults,
   VETR-01).
5. **Observability gap.** `herdCare` in `buildObservation` shows `disease`
   (`pathogen`, `severity`, `quarantined`) and the active-disease alert raises
   a high-severity `herd:<id>:attrition_risk`. But `get_herd_status` — the
   tool the alert names — omits disease and quarantine. An agent using only
   canonical reads sees only declining `healthPct` and must infer the cause.
   VETR-04 proposes adding the disease block.

## Findings touching this stage

- **VETR-04 (Medium)** — `get_herd_status` omits disease/quarantine.
- **VETR-01 (High)** — reportable-disease refusal code faults at dispatch.
