# Stage 7 - Service quality and gates

**Stage question (section 3.7):** confirm the accuracy/bias draw is applied and a low roll degrades advice rather than returning a perfect answer. Verify wage/working-condition advice actually feeds a labour cost or compliance gate so a poor draw changes an outcome rather than only a label.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed** (the exact draw was not computed).

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Executed | Draw applied | `draw = uniform(seed,'consult.reliability',clock.day,'reply:'+id,0)` (`consultation.ts` :614-620), stateless and seeded (`core/rng.ts#uniform`) | source-verified |
| Executed | Low roll degrades | `confidence` includes `(draw-0.5)*0.2` and is clamped 0.3..1 (:621-631); `confidence < 0.6` -> `suggestion = 'seek_second_opinion'` (:638-641) | source-verified |
| Effective | Poor draw changes an outcome | `unionRepLabourBlock` turns `seek_second_opinion` or `confidence < 0.6` into a `pay_payroll` rejection (`consultation.ts` :1293-1318; `labor-payroll.ts` :51-62) | source-verified |
| Effective | Advice feeds a compliance gate | **No.** No compliance, safety, comp or schedule tool reads union advice. Only `pay_payroll` does | source-verified |
| Effective | Recovery from a low roll | `consultEnablingTool('seek_second_opinion')` returns `manage_consultation action=resolve_second_opinion` (`consultation.ts` :1193-1196). `resolveSecondOpinion` writes `record.secondOpinion` (:1084-1177), but `unionRepLabourAdvice`/`unionRepLabourBlock` never read it (:1247-1318) - the block is unchanged | source-verified |
| Effective | Advice distribution | `briefQuality = min(1, max(0.5, 0.6 + len/200))` (:497); for union, `confidence = clamp(0.8*briefQuality - 0.06 + (draw-0.5)*0.2, 0.3, 1)`. Length 12 -> always < 0.6; length >= 80 -> always >= 0.64 | source-verified arithmetic |
| Observable | Alert names a next step | `consultationAlerts` -> `consultEnablingTool` (`consultation.ts` :1488-1498) | source-verified |
| Observable | Next step is correct | **No.** `consultEnablingTool` ignores topic: labour `treat` -> `spray_field`, `change_plan` -> `record_crop_plan`, `investigate` -> `scout_field` (:1188-1198) | source-verified |

## Complete trace

- **Public tool:** `consult_union_rep`, `manage_consultation` (`registry/consultation.ts` :59-163, :358-412), `pay_payroll` (`labor-payroll.ts` :19-223).
- **Registration/availability:** `M/A/E` for both; `pay_payroll` has no state predicate.
- **Dispatcher:** `invokeToolCore` (`dispatcher.ts` :1084); handler (:1556); invariant gate (:1618-1639).
- **Handler:** `requestConsultation`; `advanceConsultationNight`; `pay_payroll` invoke (`labor-payroll.ts` :25-221).
- **Engine mutation:** reply fields (`consultation.ts` :701-711); payroll ledger/cash/worker accrual (`labor-payroll.ts` :113-207).
- **Night caller:** `advanceConsultationNight` (`finance-system.ts` :184).
- **Persisted state/invariants:** `ConsultationRecord.confidence/suggestion/secondOpinion`; `assertConsultationState` (`invariants-extra.ts` :1565).
- **Observation/alert:** ready/expired union cards (`consultation.ts` :1481-1519).
- **Ledger/NAV:** payroll's own postings; the union advice moves no money itself.
- **Symbols:** `SPECIALISTS`, `CONFIDENT_CONSULT_SUGGESTIONS`, `advanceConsultationNight`, `resolveSecondOpinion`, `unionRepLabourAdvice`, `unionRepLabourBlock`, `consultEnablingTool`, `laborPayrollToolEntries`.

## Reality vs intent

The draw is real and a low roll does degrade the reply into a verification hold that blocks payroll. That is a genuine outcome, not a label - but it is a one-way outcome: the named recovery action (`resolve_second_opinion`) does not clear it, because the union gate reads only `confidence`/`suggestion`. An agent that follows the engine's own hint spends a round and remains blocked; the only real clears are a newer, higher-confidence union reply (another 5,000c, and the same brief is refused for 90 days) or letting the advice go stale - which still blocks with `ADVICE_EXPIRED`.

For the recorded fixed seed the exact draw was not computed, but the length thresholds above are seed-independent: a padded 80+ character brief can never produce a block, and a 12-character brief always does.

## Findings

- **UR-02 (High)** - the second-opinion recovery path cannot clear the union payroll block.
- **UR-04 (Medium)** - advice quality is a function of brief length and one draw, not labour state.
- **UR-07 (Medium)** - labour advice names crop enabling tools.

## Stage verdict

**Partial.** The draw changes a real gate, but the advertised recovery is dead and the guidance is not labour-specific.
