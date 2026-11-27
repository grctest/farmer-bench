# Stage 3 — Fill engine

FIXED: a live Night fill engine settles at the engine close..

## What works

- `settleLimitOrdersNight` filters resting `limit_order` items, finds a saleable bushel lot, compares `quoteCents = marketPrice(market, crop)` to the stored limit, and calls `sellSpotLot` at `quoteCents`, posting cash, recording buyer standing and emitting `LIMIT_ORDER_FILLED` (`market-system.ts:1252-1376`); it is called on every Night (`:329`).
- Rejected fills emit `LIMIT_ORDER_REJECTED` with an enabling tool; unfilled due orders emit `LIMIT_ORDER_EXPIRED` (`:1323-1401`).

## What is broken or missing for an AI agent

- Only sell-limit semantics exist (`quoteCents >= limitCents`); there is no stop, trailing-stop or buy-limit fill logic.
- `spotQuoteForLot` grade/reputation adjustment is not applied at the fill price: the fill uses raw `marketPrice`, so a limit fill can pay more than a grade-adjusted spot sale of the same lot.

## How to fix

- Use `spotQuoteForLot` as the fill price authority; add explicit stop semantics if required.

## Evidence

- Source-verified: `market-system.ts:1252-1404,329`; `markets.ts:721-791`.

Lens: Limit/stop fills and catalog provenance for base prices may both be dead.

Persona: Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.
