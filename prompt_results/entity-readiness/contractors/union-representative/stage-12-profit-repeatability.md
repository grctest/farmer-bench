# Stage 12: Profit and repeatability

Checks second-cycle support and reconciles 5,000c cost against a real labour outcome.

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
| Exact source symbols | `consultation.ts#SPECIALISTS#MAX_CONSULTS_PER_SPECIALIST#requestConsultation`; `labor-payroll.ts#pay_payroll` |

## Stage-specific reality

A second request works with a fresh 1-day lag; per-specialist cap is 6 per year (`MAX_CONSULTS_PER_SPECIALIST`) and total cap 24, leaving year-two headroom. `requestConsultation` charges 5,000c each time. The only priced consequence is a payroll block on a poor/stale draw; no wage saving or condition improvement is modeled, so the value of the advice cannot be reconciled from source. No fixed-seed season probe was run.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second engagement reachable with fresh lag | consultation.ts:96,380-388 | source-verified | full |
| Economic value of advice modeled | source-derived: no wage/condition change in state | source-verified | not established — M-1 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

M-1

## Stage verdict

Technical repeatability is supported; economic viability is not established.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
