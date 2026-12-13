# Stage 3 - Margin: is `customWorkMarginCents` posted to cash or only displayed?

## Intended

Revenue minus direct costs (fuel, labour, wear, travel) should reach cash, not just a readout.

## Source

`record_ancillary_income` (`finance.ts:2905-2995`):

- `costCents = fuelCents + laborCents + wearCents + travelCents` from caller arguments.
- `marginCents = customWorkMarginCents({ rateCents: 1, units: recordedCents, ...costs })` = `recordedCents - costCents`.
- `netCents = marginCents - liabilityCents`.
- Ledger entries: cash debit `netCents` when positive (or cash credit `-netCents` when negative), expense debits for fuel/labour/repairs/contractor expense, `custom_work` credit `recordedCents`, `losses` debit `liabilityCents`. Cash is then recomputed from the ledger (`accountBalanceCents`).

`customWorkMarginCents` (`ancillary-income.ts:132-143`) is a pure formula but its result is the cash line of the posting, so the margin basis is settled, not merely displayed.

## Assessment

Works. Note (F7, informational): the cost components are caller-supplied and unverified; inflating them only reduces the agent's own cash, so it is not a mint, but the margin is only as honest as the self-reported costs. Fix if desired: derive machine fuel/wear from the bound work order and machine instead of accepting them.

Runtime: not re-probed.
