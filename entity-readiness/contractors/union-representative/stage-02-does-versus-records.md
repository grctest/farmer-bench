# Stage 2 — What it actually does versus what it only records

**Stage verdict: Not functional (advice has no labour consumer).** The fee is
real and the reply is generated, but the `labour` advice changes no wage,
working-condition, cost or compliance variable. The engagement is a recorded
label plus a debit.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Reply carries only a closed-vocabulary `suggestion` and numeric `confidence` | `src/farmbench/engine/consultation.ts:111-119,319-323` | source-verified |
| `CONSULT_SUGGESTIONS` = investigate / treat / change_plan / seek_second_opinion / no_action — no wage or condition values | `consultation.ts:111-119` | source-verified |
| The 0.80 accuracy / 0.06 bias enter only the `confidence` formula and the low-confidence branch | `consultation.ts:299-323` | source-verified |
| `consultationsFor` callers are limited to consultation engine, its tool, and observation; no labour/cost gate reads it | repo-wide call scan: `consultation.ts:165`, `registry/consultation.ts:55,70`, `observe-views.ts:2147` | source-verified |
| The only advice consumer in the codebase is filtered to `topic==='crop' && specialistId==='agronomist'` | `src/farmbench/tools/registry/field-work-resistance.ts:127-153` | source-verified |
| `manage_mail route` creates a consultation via a fixed brief and returns nothing but dispatch state | `src/farmbench/tools/registry/letters.ts:36-55,144-167` | source-verified |
| Design intent: "returning a bounded suggestion and confidence rather than hidden truth" | `lat.md/information-programs.md:53-55` | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request',
  specialistId:'union_rep', topic:'labour', brief:'…'}`. Schema keys as stage 1.
  The letter path is `manage_mail{action:'route', letterId, toolName:
  'consult_union_rep'}` (`src/farmbench/tools/registry/letters.ts:144-167`);
  `toolName` must equal the template's `requiredAction`
  (`src/farmbench/engine/letters.ts:302-324`).
- **Registration / availability predicate.** `manage_consultation`: no state
  predicate, phase `M/A/E`. `manage_mail`: same. Neither is gated on a labour
  plan, a wage decision, or hired crew.
- **Handler.** `request` → `requestConsultation(state,'union_rep','labour',brief,
  state.clock)` (`registry/consultation.ts:31-63`). `route` → `routeLetter` with
  `letterDispatcher(state)` (`registry/letters.ts:144-166`).
- **Engine mutation.** `requestConsultation` appends a `ConsultationRecord`
  (`consultation.ts:233-245`) and posts the fee (`:246-262`). There is no wage
  field, condition field, payroll rate or compliance stamp written anywhere in
  this module. `requestConsultation` itself only validates scope; it does not
  bind the advice to a decision.
- **Scheduler / Night caller.** `advanceConsultationNight`
  (`consultation.ts:282-345`) is invoked from the Night finance composer
  (`src/farmbench/engine/finance-system.ts:139`). It writes `confidence` and
  `suggestion` onto the record and emits `CONSULT_REPLY_READY` notices
  (`consultation.ts:331-344`). It writes no labour state.
- **Persisted state + invariants.** `extendedSystems.consultations.requests`;
  `assertConsultationState` validates id uniqueness, caps, enums, day bounds and
  confidence/suggestion ranges (`invariants-extra.ts:1006-1044`). No invariant
  ties a reply to a wage or condition outcome.
- **Observation / alert.** `consultationAlerts` reports only pending/arrived
  status, not suggestion content (`consultation.ts:348-369`); `status` exposes
  `suggestion`/`confidence` as data (`registry/consultation.ts:77-78`).
- **Ledger / NAV settlement.** Fee debit is real (`consultation.ts:246-271`);
  the debited amount is the only economic effect. NAV sees it through cash
  (`src/farmbench/engine/scoring.ts:508,865-886`).
- **Exact source symbols.** `requestConsultation`, `advanceConsultationNight`,
  `CONSULT_SUGGESTIONS`, `consultationsFor`, `consultationAlerts`
  (`consultation.ts:183,282,111,165,348`); `letterDispatcher`
  (`registry/letters.ts:36`); `routeLetter`, `letterDispatchRequest`
  (`letters.ts:332,302`); `BELOW_ACTION_THRESHOLD` crop-only gate
  (`field-work-resistance.ts:140-153`).

## Findings referenced

- **H-2** — the 0.80/0.06 draw never reaches a wage or working-condition gate;
  no path converts the fee into an outcome.
- **M-4** — no freshness semantics on the reply, so "consumed advice" has no
  validity window.
