# Stage 5 - Late liability

`customWorkLateLiabilityCents`: does a late job debit cash or standing?

## Gate verdict

**Partially functional.** A reported late job does debit cash and reduce counterparty reputation,
but lateness is a caller label and the liability is capped by income actually recorded.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Helper | scales promised value by `0.25 + 0.1*min(daysLate,10)` | `src/farmbench/engine/ancillary-income.ts:152-166` | source-verified |
| Caller | `daysLate` from input, default 0 | `src/farmbench/tools/registry/finance.ts:2608-2611` | source-verified |
| Completion | `completed = input.completed !== false` (default true) | `finance.ts:2612` | source-verified |
| Neighbour check | required only when late/incomplete | `finance.ts:2618-2635` | source-verified |
| Liability | `min(recordedCents, helper)` | `finance.ts:2636-2639` | source-verified |
| Cash | liability folded into `netCents`, debited/credited | `finance.ts:2648`, `:2671-2688` | source-verified |
| Losses | liability debited to `losses` | `finance.ts:2734-2742` | source-verified |
| Standing | reputation hit when late/incomplete | `finance.ts:2787-2796` | source-verified |
| Unused helper | `postCustomWorkLateLiability` (cash then A/P) | `src/farmbench/engine/finance.ts:142-194` | source-verified |

## What works

- When lateness is reported, the cash and losses entries are real and balanced.
- A late job must name a real neighbour or is rejected `UNKNOWN_NEIGHBOUR`.

## What is broken

- Omitting `daysLate` avoids all liability (F57-03).
- If the phase cap zeroes income, the liability is zeroed too (F57-07).

## Fix

Derive lateness from a persisted deadline and always post the full liability through
`postCustomWorkLateLiability`.
