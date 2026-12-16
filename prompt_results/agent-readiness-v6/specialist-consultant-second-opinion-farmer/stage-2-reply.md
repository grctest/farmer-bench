# Stage 2 - Reply

Verdict: **Fully functional**.

Goal: a bounded, confidence-scored suggestion arrives on the due day and never reveals hidden farm state.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Night caller | `advanceConsultationNight` (`src/farmbench/engine/consultation.ts:593`) called from `src/farmbench/engine/finance-system.ts:184` | source-verified |
| RNG isolation | replies resolve on the `consult.reliability` stream (documented; draw site in the `resolveSecondOpinion` single-reply branch) | source-verified |
| Suggestion shape | `ConsultSuggestion` + `ConsultDeliverableKind` (`consultation.ts:195`), confidence-scored | source-verified |
| Freshness | expiry `addInfoDays(arrival, STALE_ADVICE_DAYS)` at `:498` and `:1276`; stale reads fail closed | source-verified |
| Hidden-truth guard | replies are advisory, confidence-scored suggestions; `lat.md/information-programs.md#Professional consultations` states they never publish hidden farm truth | source-verified (symbol + doc) |
| Observation | `consultationAlerts` feeds `buildObservation`; status readout | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - reply arrives on the Night pass of the due day.
- Effective: pass - bounded suggestion with confidence, not ground truth.
- Observable: pass - pending/delivered/stale states are disclosed with dates.
- Settled/durable: pass - reply state persists with expiry.
- Repeatable: pass - expired answers cannot be reused.

No findings at this stage.
