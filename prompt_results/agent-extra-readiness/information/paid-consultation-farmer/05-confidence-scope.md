# Stage 5 - Confidence scope

Verdict: **works**. Replies are domain-scoped and never publish hidden farm
truth, though several downstream actions consume them.

## What the stage promises

The reply is limited to the specialist's domain rather than omniscient across
the farm.

## What the code does

- Topic scope is enforced at booking: the topic must be in
  `SPECIALIST_TOPICS[specialistId]` (`src/farmbench/engine/consultation.ts:325-337`;
  map at 158-167), e.g. vet -> health only, lawyer -> contract only.
- Health consults additionally require livestock (338-350).
- The reply is a bounded `confidence` plus one `suggestion` from a closed list
  (`CONSULT_SUGGESTIONS`, 170-178) - never a farm value
  (`advanceConsultationNight`, 547-575).
- Confidence is `clamp((skill - bias + (draw-0.5)*0.2) * terms)` with
  `skill = accuracy * briefQuality` and vet standing terms (555-565).
- Deliverables are derived from recorded ledger/tax state, not hidden truth:
  accountant cash-flow projection and tax document keys (578-627).

## What works

- No reply carries herd, soil, price or other hidden engine values.
- The union-rep labour advice and contract review are gated on the persisted
  record (`unionRepLabourAdvice`, 1176-1221; `contractReviewFor`, 1250-1284).
- Consumer tools are real: `apply_advice` -> `applyNutritionistAdvice` (776-1007),
  `resolve_second_opinion` (1007-1112), payroll gate (`unionRepLabourBlock`,
  1222-1249).

## Notes

- The reply draw is recomputable from the published run seed (PC-03), so an
  RNG-aware agent knows `confidence`/`suggestion` before the reply arrives.
- Runtime: **not re-probed**.
