# Stage 6 - Caller-supplied price

Question: attempt a caller-supplied price; is the engine-derived quote authoritative and the caller price rejected?

Status: **works with an echo caveat** - caller price keys never move the reserve or the NAV mark, but they are echoed, not rejected.

## What the docs say

`lat.md/tool-domains.md` (Ignored argument policy): every declared argument must be honoured, echoed in `ignoredArgs`, or rejected with `unsupportedArgs`. `lat.md/events-markets.md`: all paths derive from persisted market state rather than caller input.

## What the code does

`bid_on_land_auction` (`land-auctions.ts:381-385`):

```ts
const ignoredArgs = ['priceCents', 'purchasePriceCents', 'salePriceCents']
  .filter((key) => input[key] !== undefined);
```

- These keys are never read into `reserveCents`, `bidCents`, `priceCents` or the ledger. They are echoed in the result data on the below-reserve, outbid and win branches (`:401`, `:419`, `:479`, `:568`, `:664`).
- The bid itself is caller-supplied **by design** - an auction is a bid - but the reserve, the neighbour ladder and the NAV mark are engine-derived:
  - reserve: `land-auctions.ts:362-373`;
  - neighbour ladder: `lease-engine.ts:842-891`;
  - NAV mark: `marketValueCents = min(catalogQuote, cashPaid)` on sale (`land-auctions.ts:589-600`), and the rent liability is `scoring.ts:1523-1585`.
- The echo is the documented policy-compliant behaviour (`tool-domains.md`: caller price keys are admitted only as an echo contract), so this is not a silent ignore.

## Probe (seed 1, day 1)

A bid carrying `salePriceCents` while the window is closed returns `AUCTION_NOT_OPEN` before `ignoredArgs` is computed (`land-auctions.ts:326-341`), so the echo is not visible on that branch. Static reading of the in-window branches shows the echo. No in-window probe was run because reaching day 250 requires ~1,000 grid ticks (operator compute constraint).

## What works

- No caller price reaches the reserve, the clearing comparison, cash or NAV.
- The engine quote is the only reserve/mark authority.

## What is broken or missing for an AI agent

- The keys are echoed rather than rejected, so an agent that passes `purchasePriceCents` thinking it is its bid silently gets the default bid (`reserveCents`, `land-auctions.ts:394`) instead of an error. A rejection with `unsupportedArgs` would be safer for an agent that cannot see the echo on early-return branches.
- Alias confusion: `bid` is a real alias for the bid, while `priceCents`/`salePriceCents` are ignored - all price-shaped names with different fates.

## Fix

- Reject `priceCents`/`purchasePriceCents`/`salePriceCents` with a structured `VALIDATION_ERROR` naming `bidCents`/`bidCentsPerAcre` as the supported spelling, or at minimum include `ignoredArgs` on every branch.
