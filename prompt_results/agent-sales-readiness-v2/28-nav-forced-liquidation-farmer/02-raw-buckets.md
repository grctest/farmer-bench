# Stage 2 — Raw buckets

Question: trace `collectRawSums`; do the summed buckets correspond to assets the agent can actually
own?

## What works

- **source-verified** `collectRawSums` (`src/farmbench/engine/scoring.ts:766-870`) sums persisted
  state only:
  - inventory: lot `valueCents` + herd `feedReserveValueCents`;
  - machinery: `machine.resaleValueCents`;
  - structures: structure NAV basis + infrastructure assets + manure facilities;
  - livestock: herd `valueCents`; apiary: colony `valueCents`;
  - crops: `pricers.cropValues`; land: `landMarketValueCents`;
  - receivables/prepaid/coop from ledger or pricers; automation, sensors, water rights, margin;
  - ecosystem credits from the pricer or the default record sum; environmental quality overlay;
  - land enterprise and contracted lease rent; debt (`finance.debtCents` + term loans, excluding
    land mortgages) and obligations + compliance liability.
- **source-verified** Every listed bucket maps to a real state collection the agent can acquire or
  hold in a season (machines, herds, colonies, lots, structures, parcels, credits, water rights).
- **source-verified** The land-mortgage exclusion avoids double-counting a parcel mortgage that is
  already in obligations (`scoring.ts:820-826`).

## What is missing for an agent

- **source-verified** `coopEquity` and `ecosystemCredits` depend on pricers that fall back to
  defaults if not supplied (`scoring.ts:800-807`); a caller that forgets a pricer silently changes
  NAV instead of throwing. The default pricers cover it, but alternate callers can drift.

No bucket was found that the agent cannot own.
