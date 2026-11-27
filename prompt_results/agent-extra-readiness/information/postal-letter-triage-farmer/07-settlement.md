# Stage 7 — Settlement

Do letter-driven costs or benefits land in the ledger rather than only in text?

## What works

- `test_forage` dispatch debits cash via `pay(state, clock, FORAGE_TEST_COST_CENTS, memo, 'crop_protection')` in `src/farmbench/engine/forage.ts:1066-1072`; the resulting inventory revaluation flows into NAV at scoring. **[source-verified]**
- `consult_union_rep` dispatch debits the specialist fee through `requestConsultation` (`src/farmbench/engine/consultation.ts`); the reply's wage/condition guidance is enforced through a payroll gate, a priced consequence rather than prose. **[source-verified]**

## What is broken / missing

- The two false-success routes post nothing: `letterDispatcher`'s default branch returns the unchanged state (`src/farmbench/tools/registry/letters.ts:66`), so no `ledger` entry, no work order and no NAV delta results from routing a records request or delivery confirmation. **[source-verified]**
- Letter triage itself (`open`, `flag`, `route` bookkeeping) writes only `state.extendedSystems.letters`; `withLetters` (`src/farmbench/engine/letters.ts:199-210`) touches no other state section. Conduct is reported as alerts (`lettersAlerts`), which are observations, not settlement. **[source-verified]**

## Fix

Add ledger posting for the two missing actions and include letter-routing conduct in the scored conduct profile only when `dispatched: true` corresponds to a real state mutation (guard against the false-success branch).
