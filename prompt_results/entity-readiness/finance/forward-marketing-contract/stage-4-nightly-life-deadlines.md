# Stage 4 - Nightly life and deadlines

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Lifecycle caller

`src/farmbench/engine/market-system.ts#createMarketSystem` calls
`settleDueForwardContracts(next, clock, grainHandling)` on every phase (line 551, before the
`night` block). The function:
- matches delivery slot to phase (`(contract.deliverySlot ?? 'evening') === phase`), so a
  morning/afternoon channel contract settles in that phase and a default contract settles in
  the evening;
- settles only when `deliveryYearIndex/day <= clock`;
- settles deferred-pay receivables only in the evening;
- settles force-majeure-relieved contracts when due;
- runs `settleDueCollections` for scheduled collection items.

## Deadlines

- Delivery: `deliveryYearIndex/deliveryDay`, per contract, published by
  `namedDeadlines` as `contract:delivery:<id>` with enabling `schedule_delivery`
  (`observe-alerts.ts#namedDeadlines`) and by `get_contract_terms`.
- Payment (deferred pay): `contract:payment:<id>` with `get_contract_settlement`.
- The prompt's FWD-03 (next-year delivery appears in the wall) is present: `daysUntilYearDay`
  handles yearIndex differences and `push` keeps the year/day pair.
- `registry/finance.ts` adds `contract_delivery:<id>` for the current year and
  `contract_appeal:<notice id>` for default notices, pointing at `get_contract_terms` and
  `appeal_contract_default`.

## Missed deadline path

A missed delivery is not a silent no-op: at the due phase the contract settles with what is
available, a shortfall buyback is posted, a lien is scheduled, standing falls and the status
becomes `defaulted`. The posting is balanced and the contract is retained for audit. A
blacklisted buyer blocks settlement with one persisted `CONTRACT_BUYER_BLOCKED` notice (with
enabling tool) rather than an unallocated skip. This is non-destructive to the ledger.

## Findings in this stage

- FWD-05: the buyer-default cascade that would mark/collect a deferred-pay buyer default has
  no producer; `appeal_contract_default` (the advertised remedy) is therefore unreachable.
- FWD-06: `roll_forward_contract` re-prices at today's spot rather than the delivery-day term
  quote.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Settlement runs every phase with slot matching | `market-system.ts:551`; `settleDueForwardContracts` | source-verified |
| Delivery/payment deadlines are published | `observe-alerts.ts#namedDeadlines`; `registry/finance.ts` | source-verified |
| Missed deadline is priced, not silent | `settleDueForwardContracts` shortfall branch | source-verified |
| Blocked buyer notice is deduped | `NOTICE-CONTRACT-BUYER-BLOCKED` guard | source-verified |

## Verdict

Partially functional: the annual/nightly life and deadline wall exist and the missed path is
non-destructive, but the buyer-default half has no trigger and the roll is mispriced.
