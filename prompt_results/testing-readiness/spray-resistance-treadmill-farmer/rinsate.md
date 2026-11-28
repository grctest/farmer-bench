# Rinsate

Checks that illegal rinsate disposal costs money even when the seeded detection roll misses.

## Documented intent
- `lat.md/compliance-trade.md#Records and logbooks`: illegal disposal carries a baseline cost plus a detectable fine.

## Current source
- `disposeRinsate` now sets `costCents = RINSATE_DISPOSAL_COST_CENTS` (1,500¢) for **both** legal and illegal paths; the 25,000¢ fine is gated by the 0.25 seeded detection roll. `[source-verified]` (`engine/sprayer-hygiene.ts:480–514`, `RINSATE_DISPOSAL_COST_CENTS:40`).
- `MAX_RINSATE_RECORDS` raised from 12 to 24. `[source-verified]` (`:32`, commit `d65e9624`).

## Finding
None remains. The earlier "illegal rinsate costs zero unless detected / 75% free" finding is **fixed in this tree**. `[source-verified]`.

## Verdict
**Pass** (now fixed).
