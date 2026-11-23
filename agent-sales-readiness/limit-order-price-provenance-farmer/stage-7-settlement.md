# Stage 7 — Settlement

If an order fills, does it post real cash or a receivable rather than only a notice? There is no fill (Stage 3), so the direct answer is no. The underlying sale machinery is healthy: `sell_spot` posts real cash and reputation, deferred contracts post receivables and later collect them, and NAV reads those balances. The gap is entirely in the missing bridge from a resting order to those settlement paths.

## What works

- `sellSpotLot` is a real state transition: it validates the lot, reduces inventory, computes `grossRevenueCents = paidQuantity * priceCentsPerUnit`, debits `cash` or `receivables` and credits `crop_sales` in a balanced ledger posting, and returns a new `FarmState` (`src/farmbench/engine/markets.ts:376-502`; [[lat.md/events-markets#Markets and risks#Markets and prices]]). [[lat.md/finance#Finance and capital#Ledger]]
- The `sell_spot` tool calls it with the engine-derived `effectivePrice` and records buyer standing: `recordSaleReputation(result.state,'elevator',result.revenueCents)` (`tools/registry/markets.ts:518-543`; `engine/reputation.ts:153-161`). Friction and queue charges are posted through the same ledger (`:544-609`).
- Deferred/failed-collection receivables are real: `sign_marketing_contract` can set `receivableCents`, and `settleDueCollections` collects `kind:'collection'` scheduled rows into cash with a balanced posting and a notice (`engine/marketing-contracts.ts:81-129`; `BUYER_DEFAULT_HAIRCUT_PCT` at `:51`, applied at `:509`). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
- Cash, grade and standing reach NAV: scoring reads `finance` and ledger-derived balances via `scoreFarmRun` (`[[lat.md/scoring]]`; `src/farmbench/engine/scoring.ts#scoreFarmRun`). The scripted driver's grain sale uses this exact path (`runner/scripted.ts:587-603`).

## What is broken or missing for an AI agent

- **F-09 — no limit fill enters any of these paths.** `sellSpotLot` callers are all explicit sale handlers (`tools/registry/markets.ts:126,529,1005`, `advanced-systems.ts:529`, `logistics.ts:856`, `market-channels.ts:549`, `engine/marketing-contracts.ts:788`, `engine/perennial-blocks.ts:485`); none reads a resting order. The `place_limit_order` handler returns `cashEffectCents:0` and touches no ledger (`markets.ts:769-786`). Buyer reputation is only moved at actual sale settlement (`reputation.ts:154-161`), so a resting order cannot build standing.
- **F-01/F-09 — the notice is not a receivable.** The limit row is written to `state.scheduled` with `kind:'limit_order'`, but `settleDueCollections` filters `kind:'collection'` (`marketing-contracts.ts:86-93`) and the other settlement consumers filter their own kinds (Stage 2). No night pass converts a resting order into a cash or receivable posting.
- **F-08 — no settlement evidence in the observation.** `buildObservation` has no "filled orders" block (`engine/observe.ts:667,1208-1338`), so even if cash changed the agent could not attribute it to an order; the persona cannot verify that its strategy worked.
- Grade, drying, shrink and mycotoxin effects do reach spot cash (`markets.ts:341-473`), but since no limit order can select a lot or quantity, none of those premium/haircut mechanics are reachable *through the order surface* — the persona's "sourced price" edge never meets the grade ladder.

## How to fix

- Wire the Stage-3 fill step directly to `sellSpotLot` (cash) or to a deferred receivable that `settleDueCollections` can collect; reuse `settledLotPriceCents` so grade, provenance and buyer terms are preserved, and call `recordSaleReputation` on fill.
- Add `fillCents`, `lotId`, `buyerStandingDelta` and `settlementAccount` to the fill result and to a `fillNotice` that `buildObservation` projects alongside `notices`/`opportunities`.
- Add a fixed-seed integration test asserting that a crossing changes `finance.cashCents`, posts a balanced ledger entry and raises the buyer's reputation score, and that a deferred fill creates a collectible receivable.

## Evidence

Source-verified: `engine/markets.ts:376-502`; `tools/registry/markets.ts:95-148,518-609`; `engine/reputation.ts:153-161`; `engine/marketing-contracts.ts:51,81-129,509`; `engine/observe.ts:667,1208-1338`; `runner/scripted.ts:587-603`; `engine/scoring.ts#scoreFarmRun`. No probe-confirmed settlement (F-12); NAV evidence is the committed `docs/reference/scripted-year-baseline.json`.
