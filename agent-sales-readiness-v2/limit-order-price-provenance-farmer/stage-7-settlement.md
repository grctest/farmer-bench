# Stage 7 — Settlement

If an order fills, the settlement is real: `sellSpotLot` decrements the same inventory lot, posts balanced cash/marketing entries, and the night engine records buyer standing. This closes v1 F-09's "real settlement exists but is unreachable from a resting order" for limits; stops remain unreachable.

## What works

- The fill branch calls `sellSpotLot(next, lot.id, crop, fillQuantity, quoteCents, clock, 0, fillQuantity, 'Limit order fill: <id>', 'cash')` (`src/farmbench/engine/market-system.ts:965-972`), reusing the canonical spot-settlement path used by `sell_spot`. [[lat.md/events-markets#Markets and prices]]
- The resulting state carries the ledger/cash mutation from `sellSpotLot`, and `recordSaleReputation(next, 'elevator', sold.revenueCents)` (`:985`) updates buyer standing from the realized cash.
- A `LIMIT_ORDER_FILLED` notice with `uniqueNoticeId` is appended (`:974-984`), and unfilled orders past due day get `LIMIT_ORDER_EXPIRED` (`:986-1005`), so both outcomes are observable.
- `tests/unit/engine/p0-markets-core-integrity.test.ts:304,327` assert a fill reduces quantity/posts cash and that an unfilled order produces an expiry notice.

## What is broken or missing for an AI agent

- **F-04:** the same settlement machinery is unreachable from a stop order because no stop tool or trigger branch exists.
- **F-05:** the agent cannot observe a fill until the next Night; the placement result is `NOT_SIMULATED` and there is no "pending fill" projection on the order row beyond the `crossing` boolean.
- The fill uses `sellSpotLot` with zero drying/shrink arguments (`:970-971`), so a wet bushel lot can fill at the headline quote without the moisture dockage that a manual `sell_spot` would apply — a cross-surface inconsistency worth flagging.

## How to fix

- Route limit fills through the same quote-with-shrink/drying path used by `sell_spot` (or document that limit fills are dry-bushel only).
- Add `pendingFillCents`/`enablingTool: 'get_observation'` to the placement result and implement the stop trigger branch.

## Evidence

Source-verified: `market-system.ts:965-1005`; `tests/unit/engine/p0-markets-core-integrity.test.ts:304,327`; `markets.ts:262-270`. Runtime probe unavailable (EIO), see folder README.
