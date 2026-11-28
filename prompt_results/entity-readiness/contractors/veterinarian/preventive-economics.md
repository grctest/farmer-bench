# Stage 12: Preventive, diagnostic and reproductive economics — Veterinarian

Verdict: Partially functional (source-only). Re-audited 2026-11-28.

Preventive diagnostics and reproductive procedures are real actions with persisted outcomes: routine care specs in `care.ts#CARE_TASK_SPECS` post `veterinary` fees (`care.ts:171-176`); `advanced-reproduction.ts:136` posts a `veterinary` debit; `call-vet.ts#callVetLivestock` is the 8,000¢ procedure. Prices in the prompt are provisional catalog values, not all independently wired as tools.

## Evidence matrix

| Claim | Source symbol / line | Evidence class |
|---|---|---|
| Specialist profile and persisted draw | `consultation.ts#SPECIALISTS,#advanceConsultationNight` | source-verified |
| Downstream consumer of advice | see stage facts above (exact symbols cited) | source-verified |
| Fee posts once to `professional_fees` | `consultation.ts#requestConsultation:441-464` | source-verified |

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

- **VET-06** — new vet-engine module is unwired; live handler is still the private duplicate (Medium). Detailed evidence, exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Regression expectation (source-derived, not probed)

- Positive: a resolved, fresh, quality-passing reply changes the named downstream gate or action outcome.
- Negative: a stale, low-confidence or conflicted reply is refused or redirected without charging a second fee. Not executed in this audit.
