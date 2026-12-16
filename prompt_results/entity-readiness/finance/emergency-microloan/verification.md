# Verification and limits — emergency microloan

## Checked

- `src/farmbench/engine/credit.ts` (cap, period rate/days, annual equivalent, prefix, open-loan lookup, next charge day, observation, distress reason, draw cap, interest helper), `src/farmbench/engine/finance.ts` (`requestEmergencyMicro`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`), `src/farmbench/tools/registry/finance.ts` (`request_emergency_micro`, `repay_term_loan`), `src/farmbench/engine/finance/lending-night.ts`.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes EM-01..EM-04 (cross-checked) |

## Confidence

High on the cap/id/distress structure; high on EM-D (the balance is the charge base in source); low on economics.
