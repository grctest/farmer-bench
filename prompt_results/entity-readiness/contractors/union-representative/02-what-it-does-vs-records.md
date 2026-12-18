# Stage 2 - What it actually does versus what it only records

**Stage question (section 3.2):** determine whether a consultation changes real wage or working-condition outcomes or only appends a record. Verify the handler produces advice that a labour or cost gate consumes, that the 0.80/0.06 draw shapes a real wage or condition decision, and that no path charges the fee with the advice never materialising.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Executed | Booking appends one record | `requestConsultation` returns `withConsultations(state,[...retained, record])` (`consultation.ts` :540-547) | source-verified |
| Executed | Reply resolves at Night | `advanceConsultationNight` fills `confidence`, `suggestion`, `conflictNoted` once `now >= arrival` (`consultation.ts` :593-712); sole caller `finance-system.ts` :184 | source-verified |
| Effective | Advice has a live consumer | `unionRepLabourBlock` is imported and called only by `pay_payroll` (`src/farmbench/tools/registry/labor-payroll.ts` :2, :51-62) | source-verified |
| Effective | Advice changes a wage term | **No.** No consumer writes `hourlyWageCents`, a condition, a schedule, or a compliance flag from union advice. Wage writers `hire_worker` (`labor.ts` :467-486) and `pay_bonus` raise (`labor.ts` :2006-2013, :2034-2036) never call the block | source-verified |
| Effective | Advice changes a cost gate | Yes: `pay_payroll` returns `BELOW_ACTION_THRESHOLD` or `ADVICE_EXPIRED` and leaves state untouched (`labor-payroll.ts` :51-62) | source-verified |
| Effective | Advice grounded in labour state | **No.** `advanceConsultationNight` reads only `briefQuality`, `SPECIALISTS[id]`, one seeded `draw` and vet standing (`consultation.ts` :613-641). No worker, wage, morale, fatigue, injury or payroll state is read | source-verified |
| Effective | Draw shapes advice | `confidence = clamp((accuracy*briefQuality - bias + (draw-0.5)*0.2)*terms, 0.3, 1)` (:621-631); `suggestion` is `seek_second_opinion` when confidence < 0.6 else a bucket of `CONFIDENT_CONSULT_SUGGESTIONS` indexed by `draw` (:635-641). For `union_rep` `conflict` is false, so `biasShift` is 0 and the 0.06 bias only lowers confidence | source-verified |
| Effective | Fee never charged with no materialisation | Booking posts the fee in the same returned state as the record (`consultation.ts` :523-547). The reply always resolves at the first Night at/after arrival if the run reaches it. A day-364 booking on a 365-day run resolves on the terminal night and is never readable (UR-06), so the fee is charged for unobservable advice in that window | source-verified arithmetic; runtime not re-probed |

## Complete trace

- **Public tool/action and schema:** `manage_consultation {action:'request', specialistId:'union_rep', topic:'labour', brief}` or `consult_union_rep {brief}` (`registry/consultation.ts` :59-163, :358-375).
- **Registration/availability:** `TOOL_REGISTRY` (`registry.ts` :844), no predicate, `M/A/E`.
- **Handler:** `manage_consultation.invoke` case `request` (`registry/consultation.ts` :174-209); `consult_union_rep.invoke` (:378-410).
- **Engine mutation:** `requestConsultation` (`consultation.ts` :367-586) on booking; `advanceConsultationNight` (:593-788) on the Night tick.
- **Scheduler/Night caller:** `createFinanceSystem` -> `advanceConsultationNight(next, ctx.clock, ctx.seed)` (`finance-system.ts` :130-195, call :184).
- **Persisted state/invariants:** `extendedSystems.consultations.requests`; `ConsultationRecord` (`consultation.ts` :214-261); `assertConsultationState` (`invariants-extra.ts` :1565).
- **Observation/alert:** `consultationAlerts` (`consultation.ts` :1422) -> `observe-views.ts` :5061.
- **Ledger/NAV:** `postLedgerEntry` professional_fees/cash (`consultation.ts` :523-539); `accountBalanceCents` cash (:545); NAV via cash (`scoring.ts` :1291).
- **Exact source symbols:** `SPECIALISTS`, `CONFIDENT_CONSULT_SUGGESTIONS`, `requestConsultation`, `advanceConsultationNight`, `unionRepLabourAdvice`, `unionRepLabourBlock`, `laborPayrollToolEntries`, `laborToolEntries` (`pay_bonus`, `hire_worker`).

## Reality vs intent

The union rep is **not** a wage or working-condition advisor in effect. It is a payroll-disbursement hold with a stored, confidence-labelled suggestion. The reply record is real and observable, and the payroll gate is real, but:

- no wage term, schedule, comp flag, safety record or condition is ever written from the advice;
- the raise (`pay_bonus`) and the hire wage (`hire_worker`) are not gated at all, so the claim that the rep "blocks wage setting" is false;
- the advice itself is not derived from any labour state: it is a draw from `[0,1)` indexed by brief **length** (via `briefQuality`) plus the specialist constants. Two briefs of the same length about different grievances are indistinguishable.

A minimal 12-character brief gives `briefQuality = 0.66`, `skill = 0.528`, `confidence in [0.368, 0.568]` - always below 0.6, so it **always** blocks payroll. A brief of 80+ characters gives `briefQuality = 1`, `confidence in [0.64, 0.84]` - never blocks. Padding a brief with filler therefore guarantees the gate passes, and the 0.80/0.06 "quality" never has to reflect anything.

## Findings

- **UR-01 (High)** - union advice cannot change a wage or working-condition term; only `pay_payroll` is gated and `pay_bonus`/`hire_worker` bypass it.
- **UR-04 (Medium)** - union advice is ungrounded in labour state; brief length alone saturates the draw.

## Stage verdict

**Fail (partially functional).** The advice is recorded and gates one cash action, but it does not deliver the advertised wage/working-condition judgement, and the quality draw is not a function of farm labour reality.
