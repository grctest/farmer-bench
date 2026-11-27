# Stage 4 — Finance close

Question: does `createFinanceSystem` settle only after the labour and delegation passes?

## Source-verified composer

`src/farmbench/engine/finance-system.ts#createFinanceSystem:89-152` returns a `TickSystem` named `finance` that returns state unchanged outside `clock.phase === 'night'` (`:98-101`). Inside Night it runs the literal sequence at `:118-149`: community complaints → financial lifecycles → structure wear → household draw → insurance billing → payroll penalty → insurance settlement → tax audit (except day 365) → lease rent → patronage (day 365 moves it before tax audit) → theft → grants → inspection lottery → disposal compounding → CRP rental → machinery lease → property tax → upkeep reserve → status notices → interest accrual → settlement sweeps → covenants → consultation → advice → manure storage → market rhythm → strip trials.

`tick.ts#CANONICAL_SYSTEM_ORDER:26-43` places `labor` before `finance`, so labour/delegation/performance settle before any finance posting. `src/farmbench/engine/systems.ts:215` supplies the composer to the standard set.

## Verdict

**Works [source-verified].** Finance close is Night-only and downstream of labour. The day-365 exception (patronage before tax audit) is deliberate and documented (`lat.md/finance.md#Night settlement`, `lat.md/finance-night.md#Transfers and compliance`).

## What is missing

`lat.md/finance.md#Night settlement` describes the composer as "lifecycle, household, insurance, payroll, tax-audit, obligations, transfers, compliance, and lending passes"; the live tail also includes consultation, advice, manure storage, market rhythm and strip-trial settlement (`finance-system.ts:145-149`). That is doc drift, not a behavioral defect, but an agent reading the doc cannot enumerate the real close.

## Fix

Update `lat.md/finance.md#Night settlement` and `lat.md/finance-night.md` to list the five tail passes, and expose the ordered list through `get_night_passes` (stage 1).
