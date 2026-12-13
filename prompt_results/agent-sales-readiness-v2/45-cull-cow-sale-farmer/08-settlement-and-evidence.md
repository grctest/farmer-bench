# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

Runtime status: **not re-probed** (see `verification.md`).

## What the source shows

- Cash: `sellLivestock` posts net auction proceeds to `cash`
  (`src/farmbench/tools/livestock/registry-livestock.ts:2960-2982`);
  `cull_livestock` posts through `recordSale`
  (`src/farmbench/tools/registry/animal-care.ts:267-287`).
- Herd/NAV: head and book value are removed, mortality is written off, and the
  herd is dropped at zero head (`registry-livestock.ts:2925-2980`).
- Receivables: none - both are cash sales.
- Buyer standing: `recordSaleReputation` on `livestock_buyer`
  (`registry-livestock.ts:2985-2995`); `cull_livestock` does not update standing.

## What is broken or missing

- **The price curve is bypassed at `cull_livestock`** (see `03-engine-price-curve.md`),
  so the same animal can realize different cash depending on the outlet.
- **Transport economics are incomplete**: shrink/mortality discount proceeds
  but freight is never charged; `cull_livestock` fixes transport at standard/4h.
- **No standing update at `cull_livestock`** even though it is an economic sale.
- **No receipt id / notice** for either cull (see `07-settlement-ticket.md`).
- **No year-long evidence** measured; this audit did not run the season.

## How to fix

1. Unify both cull outlets on `sellLivestock`'s curve and settlement.
2. Charge freight or publish a net-price formula.
3. Update standing on every cull sale.
4. Add receipts and notices, then run a seeded regression across a full year.
