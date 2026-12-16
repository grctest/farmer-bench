# Stage 4 - Separate postings

- Status: **works**, with a Medium capacity gap.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `hostAgritourism` ledgers (`diversified-enterprises.ts:578-603`), `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` (83), `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`.

## What works

- Revenue posts `cash` debit / `other_income` credit.
- Labour posts `custom_work` debit / `cash` credit - a second, balanced entry, so the net cash is revenue minus labour and the two effects are separable in the journal.
- Standing is adjusted on the neighbour through `adjustNeighbourStanding`.

## What is broken

- Owner hours are only checked against a private daily constant (`MAX_AGRITOURISM_OWNER_HOURS_PER_DAY`), not against the farm's shared owner-hour budget (`ownerHoursForState`/`ownerHourConflict`). Agritourism can therefore consume owner time already committed to field work without a conflict.
- The labour leg debits `custom_work`, an income account, rather than a labour expense account.

## Fix

Charge the owner hours through the scheduler capacity authority (`ownerHourConflict` against `ownerHoursForState`) and debit `labor` instead of `custom_work`.
