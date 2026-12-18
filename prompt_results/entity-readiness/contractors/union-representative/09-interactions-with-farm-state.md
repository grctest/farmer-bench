# Stage 9 - Interaction with fields, herds, machines and staff

**Stage question (section 3.9):** the rep consumes persisted labour and ledger state and binds no work order, machine, field or herd. Verify no hidden dependency on machine capacity, that advice cannot itself mutate crop or livestock state, and that its only state effects are the consultation record and the fee debit.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Reachable | No hidden prerequisite | `consult_union_rep`/`manage_consultation` declare no `available` predicate and no `prerequisite`; `availableToolsForState` admits them in every interactive phase (`registry.ts` :1054-1088) | source-verified |
| Reachable | Can be used with no staff | The union request has no labour-domain gate and `requestConsultation` reads no `state.labour` (health topic is the only labour/livestock-dependent branch, `consultation.ts` :399-411) | source-verified |
| Executed | Binds no work order/machine/field/herd | `requestConsultation` writes only `extendedSystems.consultations`, `ledger`, `finance.cashCents` (`consultation.ts` :540-547); `advanceConsultationNight` writes consultations and notices only for union (:739-760) | source-verified |
| Executed | No machine-capacity dependency | No `capacityResourcesForState`, machine or scheduler call in the union path (`consultation.ts` :367-788, :1247-1318) | source-verified |
| Effective | Advice cannot mutate crops/livestock | `applyNutritionistAdvice` is the only advice-to-herd writer and rejects non-nutritionist records (`consultation.ts` :854-868). No union equivalent exists | source-verified |
| Effective | Only state effects | Record + fee debit at request; notices + confidence/suggestion fields at reply; refund/forfeiture + record removal at cancel | source-verified |
| Effective | Consumes labour state | **No.** It consumes cash/ledger and the clock, but no worker, wage, morale, fatigue, injury or schedule state (UR-04) | source-verified |
| Settled | No reputation or herd side effect on reply | `advanceConsultationNight` reputation deltas are guarded to vet/agronomist/nutritionist (`consultation.ts` :761-786); union gets none | source-verified |

## Complete trace

- **Public tool:** `consult_union_rep`, `manage_consultation` (`registry/consultation.ts` :59-163, :358-412).
- **Registration/availability:** `TOOL_REGISTRY` (`registry.ts` :844); no predicates.
- **Dispatcher:** `invokeToolCore` (`dispatcher.ts` :1084); prerequisites (:1264-1283) are absent.
- **Handler:** `requestConsultation`, `advanceConsultationNight`, `cancelConsultation`.
- **Engine mutation:** consultations seam + ledger + cash + notices.
- **Night caller:** `finance-system.ts` :184.
- **Persisted state/invariants:** `assertConsultationState` (`invariants-extra.ts` :1565); `assertStateInvariants` hub (`invariants.ts` :198).
- **Observation/alert:** `consultationAlerts` -> `observe-views.ts` :5061.
- **Ledger/NAV:** professional_fees/cash; NAV via cash.
- **Symbols:** `requestConsultation`, `advanceConsultationNight`, `cancelConsultation`, `applyNutritionistAdvice`, `assertConsultationState`.

## Reality vs intent

The union rep is properly isolated: no machine, field, herd or work-order binding, no hidden capacity dependency, and no crop or livestock mutation. Its only durable effects are the consultation record, notices and the fee ledger legs. The one mismatch with the design description is that it does not actually consume labour state at all - it can be engaged on a farm with no workers and its reply cannot reflect wages or conditions.

**Out-of-scope adjacent observation (not counted as a union finding):** on the shared `manage_consultation` tool, `applyNutritionistAdvice` can return `SECOND_OPINION_REQUIRED` (`consultation.ts` :877-890) and `COPPER_RISK` (:940-953), but neither literal is registered in `src/farmbench/tools/tool-codes.ts`. The dispatcher converts an unregistered handler code into `HARNESS_ERROR` (`dispatcher.ts` :1575-1588). This is a nutritionist-path defect, not reachable through the union rep, and is recorded here only because it shares the consultation tool.

## Findings

None specific to the union rep (UR-04 covers the missing labour-state input).

## Stage verdict

**Pass.** No hidden dependencies or cross-domain mutation; the only state effects are the record, notices and fee legs.
