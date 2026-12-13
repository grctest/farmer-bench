# Stage 6 - Intent versus settlement

Question: does `markets.ts#place_limit_order` only record intent with no cash, and is there a live executor that actually settles?

## Verdict

Fully functional. `place_limit_order` records a resting intent, and `settleLimitOrdersNight` executes it at Night at the authoritative spot quote. The prompt's suspect premise ("no executable sale follows the signal") is false for limit orders; it is true for the cash bid (F03-1).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Tool registration | `tools/registry/markets.ts` `place_limit_order` (366) | source-verified | Pass |
| Caller limit price admitted | `input-schema-fallbacks.ts:805` lists `priceCents` for the tool | source-verified | Pass (as a threshold) |
| Intent persisted | Resting order stored as a scheduled `limit_order` item (`market-system.ts:1690`) | source-verified | Pass |
| Night executor | `market-system.ts#settleLimitOrdersNight` (1685+) called from `market-system.ts:559` | source-verified | Pass |
| Fill condition | `quoteCents >= limitCents` (relative line 85) |
| Fill price | `sellSpotLot(..., quoteCents, ...)` - the authoritative quote, not the limit (relative line 105-110) | source-verified | Pass |
| Fill notice | Stable id per order, message names quote and limit (relative line 128) | source-verified | Pass |
| Expiry path | Expired-unfilled notice, no cash (relative line 140) | source-verified | Pass |
| Rejection path | Night-close block with enabling tool (relative line 100) | source-verified | Pass |
| Cash bid execution | No executor consumes `cashBidCents` | source-verified | **Gap - F03-1** |

## Trace

A limit order is stored as a scheduled item carrying the crop, quantity and caller limit. On Night closes the executor re-reads the lot and its canonical quote, applies the same sale gates as `sell_spot` (byproduct, lien, buyer standing, specialty identity, finished-good, elevator profile/moisture), and if `quote >= limit` sells the unreserved quantity through `sellSpotLot` at the quote. Cash moves only on a fill; an unfilled order expires after its window. The caller price is therefore a threshold, never a settlement price.

## Findings

- **F03-5 (Low, premise correction)** - the executor exists; the "intent only" claim is stale.
- **F03-1 (High)** - the cash bid, unlike the limit order, has no execution path.
