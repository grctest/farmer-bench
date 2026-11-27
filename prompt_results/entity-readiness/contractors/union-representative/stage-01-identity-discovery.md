# Stage 1: Identity, service ID and discovery

Verifies that union_rep is a distinct, discoverable specialist and that both advertised entry names resolve to a live handler.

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
| Exact source symbols | `consultation.ts#SPECIALISTS#SPECIALIST_TOPICS`; `tools/registry/consultation.ts#consultationToolEntries#CONSULTATION_TOOL_ALIASES`; `tools/registry.ts#TOOL_BY_NAME#exportToolSchemas`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor#COMMON_TOOL_ARG_KEYS` |

## Stage-specific reality

`SPECIALISTS.union_rep` is a distinct key with label 'Union representative', costCents 5_000, lagDays 1, accuracy 0.8, bias 0.06, conflict false (`consultation.ts:71-78`); `SPECIALIST_TOPICS.union_rep = ['labour']` (`:161`). `manage_consultation status` publishes all of these before booking. `consult_union_rep` is registered as a second tool entry (`consultation.ts:306-349`), but its exported fallback schema omits the brief/requestKey arguments the handler reads (H-1).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| union_rep identity, fee/lag/accuracy/bias | consultation.ts:71-78 | source-verified | full |
| Exactly one registry entry per advertised name; alias resolves | registry/consultation.ts:34,306; registry.ts:635-675 | source-verified | full |
| Exported schema admits every handler argument | registry/consultation.ts:306-325; input-schema-fallbacks.ts:881-900 | source-verified | partial — H-1 |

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

H-1

## Stage verdict

`manage_consultation status` is a provider-visible read in M/A/E. Fee and lag are visible before committing; the direct tool's published schema is not argument-complete, so a strict native caller cannot supply the documented brief (H-1).

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
