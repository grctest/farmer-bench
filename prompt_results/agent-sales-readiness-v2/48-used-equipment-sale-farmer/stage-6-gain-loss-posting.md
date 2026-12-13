# Stage 6 - Gain/loss posting

Question: trace the cash delta and any gain/loss entry; is the difference between book and resale booked?

## What works

- `sell_machine` computes `bookValue = machineBookValueCents(machine, equipmentLedgerBalance)` and splits `gainCents`/`lossCents` against net proceeds (`src/farmbench/tools/registry/machinery.ts:1518-1522`).
- It posts balanced entries in one ledger transaction (`machinery.ts:1523-1575`): `cash` debit for proceeds, `equipment` credit for book value, `other_income` credit for a gain, `equipment_disposal_loss` debit for a loss.
- The response reports `proceedsCents`, `grossCents`, `commissionCents`, `transportCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents` and `lossCents` (`machinery.ts:1592-1612`), so the reconciliation is observable.
- `machineBookValueCents` caps the recorded purchase cost by the equipment ledger balance for in-run purchases and derives the basis from full-condition value for opening-fleet machines with no recorded cost (`machinery.ts:1996-2015`).

## What is broken or missing

- No posting defect: every sale through the tool books the difference, and the sum of entries is balanced by construction (cash + loss = book + gain).
- The pre-sale observation book value can differ from the posted book value (FB-48-03).

## Fix

No fix beyond FB-48-03.
