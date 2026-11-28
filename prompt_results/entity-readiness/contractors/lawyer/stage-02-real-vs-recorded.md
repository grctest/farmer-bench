# Stage 2: What it actually does versus what it only records — Lawyer

Verdict: Partially functional (source-only). Re-audited against current source on 2026-11-28.

A consultation writes a `ConsultationRecord` and a `CONSULT_REPLY_READY` notice (`consultation.ts:630-639`); advice is advisory and never publishes hidden truth (`:506-515`). Real state change comes from a distinct action — e.g. `applyNutritionistAdvice` (`:723-823`), `call_vet` (`call-vet.ts`) or `contractReviewVerdict` (`:118-128`).

## Evidence matrix

| Claim | Source symbol / line | Evidence class |
|---|---|---|
| Specialist identity, fee, lag, accuracy, bias, conflict, topic | `src/farmbench/engine/consultation.ts#SPECIALISTS (29-79), #SPECIALIST_TOPICS (153-162)` | source-verified |
| Brief/budget gates and fixed fee posting | `src/farmbench/engine/consultation.ts#requestConsultation (295-504)` | source-verified |
| Reply stream, lag and bounded suggestion | `src/farmbench/engine/consultation.ts#advanceConsultationNight (516-669), #CONSULT_SUGGESTIONS (164-171)` | source-verified |
| Single provider-visible consult tool | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries (34-305); registry.ts#providerVisibleTools,#exportToolSchemas (736-738,802-822)` | source-verified |
| Standing, alerts and freshness | `src/farmbench/engine/consultation.ts#consultationAlerts (1215-1291), #consultEnablingTool (1001-1017), #consultationIsFresh (1025-1034)` | source-verified |
| Cancellation and refund policy | `src/farmbench/engine/consultation.ts#cancelConsultation (1300-1355)` | source-verified |
| Night caller and invariant durability | `src/farmbench/engine/finance-system.ts:145; engine/tick.ts#runTick; engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Stage-specific: What it actually does versus what it only records | A consultation writes a `ConsultationRecord` and a `CONSULT_REPLY_READY` notice | source-verified |

## Complete trace

| Layer | Current-source trace |
|---|---|
| Public tool / action and schema | `manage_consultation` (domain `observe`, phase `M/A/E`) with `action=request|status|cancel|apply_advice|resolve_second_opinion` and aliases (`tools/registry/consultation.ts:34-305`). **S-01:** documented `request_consultation` is alias-only. |
| Registration / availability | Single entry at `:34-305`; alias table `CONSULTATION_TOOL_ALIASES:29-31`; `findTool` resolves aliases (`registry.ts:674-676`); provider view/schema export at `:736-738,802-822`. |
| Handler / engine mutation | Handler dispatches to `requestConsultation`, `cancelConsultation`, `applyNutritionistAdvice`, `resolveSecondOpinion` and status reads (`consultation.ts:295-504,723-823,938-992,1300-1355`). |
| Scheduler / Night caller | `finance-system.ts:145` calls `advanceConsultationNight` each Night; it resolves due replies on `consult.reliability` (`consultation.ts:516-669`). |
| Persisted state / invariants | `state.extendedSystems.consultations.requests`; `state.ledger`/`finance.cashCents`; `state.reputation` for standing-tracked specialists; `assertStateInvariants` on consultation seams. |
| Observation / alert | `consultation.ts#consultationAlerts` (`:1215-1291`), `consultEnablingTool` (`:1001-1017`), `CONSULT_REPLY_READY` notice (`:630-639`), `observe-alerts.ts:2296` mapping. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry` posts one `professional_fees` debit + `cash` credit at request; `scoring.ts#scoreFarmRun` counts it in NAV; no second charge at reply. |

## Findings touching this stage

- **S-03** — ready replies emit a notice but no advisory alert naming the next tool for most specialists (Medium). Detailed evidence, exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
- **LAW-05** — legal-review verdict is bound into one sale outlet, not every contract-sensitive outlet (Medium). Detailed evidence, exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Regression expectation (source-derived, not probed)

- Positive: a correctly-formed request with a valid brief/topic, adequate cash and an open budget routes to the named handler and mutation in the trace above.
- Negative: named guard paths reject with specific codes (`VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONSULT`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`) before money or state moves. Neither outcome was executed in this audit.
