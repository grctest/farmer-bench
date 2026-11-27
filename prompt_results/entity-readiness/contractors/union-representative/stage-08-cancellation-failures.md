# Stage 8: Cancellation, penalties and failure modes

Checks non-destructive rejection codes and that no path charges without advice.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `manage_consultation` (order 92.6, domain `observe`, phase `M/A/E`; actions request/status/apply_advice/cancel/resolve_second_opinion) and `consult_union_rep` (order 92.65, domain `observe`, phase `M/A/E`); alias `request_consultation` → `manage_consultation` via `CONSULTATION_TOOL_ALIASES` |
| Exported schema | `manage_consultation` has a hand-written closed schema admitting action/verb, specialistId/specialist_id, topic/subject, brief/question, requestKey/key, id variants with conditional required clauses. `consult_union_rep` declares no inputSchema; `TOOL_REGISTRY` generates a closed fallback from `fallbackArgKeysFor('consult_union_rep')` = `['action'] + COMMON_TOOL_ARG_KEYS`, which does not contain brief/question/requestKey/letterId (H-1). Dispatcher validation uses the broad open `validationInputSchema`, so direct calls still pass. |
| Registration / availability | `consultationToolEntries` spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on duplicate names at module load; no `available`/`prerequisite` filter, so both entries are provider-visible and phase-available in M/A/E. |
| Handler | `manage_consultation` case 'request' → `requestConsultation`; case 'cancel' → `cancelConsultation`; `consult_union_rep` → `requestConsultation(state,'union_rep','labour',brief,...,requestKey)`; `pay_payroll` → `unionRepLabourBlock`. |
| Engine mutation | Appends a `ConsultationRecord` to `extendedSystems.consultations.requests`, posts a balanced `professional_fees` debit / `cash` credit of 5,000c, and recomputes `finance.cashCents` from the ledger. |
| Scheduler / Night caller | `advanceConsultationNight` is called from `src/farmbench/engine/finance-system.ts#createFinanceSystem` on Night; resolves due replies on the isolated `consult.reliability` stream. |
| Persisted state / invariants | `extendedSystems.consultations.requests`; caps `MAX_CONSULTATIONS`=24 and `MAX_CONSULTS_PER_SPECIALIST`=6/year; validated by `assertConsultationState` in `invariants-extra.ts`, reached from `assertStateInvariants`. |
| Observation / alert | `consultationAlerts` (pending/ready/expired, deadlineDay=arrivalDay) is spread into observation via `observe-views.ts#buildObservationContext`; `CONSULT_REPLY_READY` notice on resolution; `manage_consultation status` publishes fee, lag, accuracy, bias, topics, confidence, suggestion and expiry. |
| Ledger / NAV settlement | `postLedgerEntry` debits `professional_fees` 5,000c / credits `cash`; cancel refunds by crediting `professional_fees` and debiting `cash` for union_rep; `scoreFarmRun` reads `computeNav` from ledger-derived cash. |
| Exact source symbols | `consultation.ts#requestConsultation#cancelConsultation#advanceConsultationNight`; `core/errors.ts#TOOL_RESULT_CODES` |

## Stage-specific reality

`cancelConsultation` returns `NOT_FOUND` for unknown id, `PRECONDITION_FAILED` for a resolved consult, and refunds only unreplied union_rep/accountant consults (`consultation.ts:1300-1354`). `requestConsultation` emits `UNKNOWN_SPECIALIST`, `VALIDATION_ERROR` (topic/brief/horizon), `DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED` and `INSUFFICIENT_FUNDS`, all leaving state unchanged. Reply resolution never charges again; the Night path only writes confidence/suggestion.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Specific rejection codes, state unchanged | consultation.ts:303-420,1300-1354 | source-verified | full |
| Cancellation refund is balanced and once-only | consultation.ts:1312-1353 | source-verified | full |
| Same-day duplicate can charge twice | consultation.ts:356-376 | source-verified | defect — H-2 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | partial |
| Repeatable | source-only |

## Findings

H-2, M-2

## Stage verdict

Guard paths are non-destructive with one duplicate-billing hole.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
