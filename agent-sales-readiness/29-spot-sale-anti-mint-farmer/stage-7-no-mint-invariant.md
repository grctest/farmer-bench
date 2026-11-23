# Stage 7 — No-mint invariant

The agent's final claim is that no transition creates cash without a matching asset leaving. That invariant is genuinely enforced at the ledger boundary and checked every tick, but the price passed into the settlement primitive is still caller-supplied by convention. The engine guards quantity, positive value and ledger balance; it does not guard that the price equals a market/state-derived quote.

## What works

- `sellSpotLot` (`src/farmbench/engine/markets.ts:376-502`) validates quantity, price, drying fee and paid quantity (`:396-408,504-512`), requires sufficient inventory (`:409-418`), computes `grossRevenueCents = paidQuantity × priceCentsPerUnit` and `revenueCents = gross − dryingFee` (`:419-426`), reduces only the sold lot's `quantity` and proportional `valueCents` (`:432-444`), and posts a balanced ledger: cash/receivables debit, storage fee debit, `crop_sales` credit for gross (`:445-484`). Cash is increased by exactly `revenueCents` for cash settlement (`:427-431,485-501`).
- The engine-side anti-mint floor lives in `settledLotPriceCents`: a lot book value above the graded market is only realizable with an explicit premium signal, otherwise the price is clamped and floored to the graded quote (`src/farmbench/engine/market-sale-paths.ts:152-184`). Mycotoxin suspect lots are downgraded to `sample` before pricing (`src/farmbench/tools/registry/markets.ts:428-436,469-473`).
- A hard state invariant checks the cash leg on every tick and snapshot: `assertLedger` throws unless `accountBalanceCents(state.ledger,'cash') === state.finance.cashCents` (`src/farmbench/engine/state/invariants.ts:696-701`), invoked by `assertStateInvariants` in the canonical tick (`src/farmbench/engine/tick.ts#runTick`; [[lat.md/simulation#Tick ordering]]).
- NAV is real: `computeNav` folds `state.finance.cashCents` and inventory book value (`src/farmbench/engine/scoring.ts:372,476-482`), and forced-liquidation uses a 0.85 inventory haircut / par receivables (`:497-512`). So a sale converts an inventory bucket into cash at par and cannot silently inflate NAV unless the price itself is inflated.
- Receivables are supported explicitly: `settlementAccount: 'receivables'` increases accounts rather than cash and rejects fee-over-gross (`markets.ts:386,424-426,445`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **F-05 — the engine primitive is price-trusting.** `sellSpotLot` accepts `priceCentsPerUnit` from its caller and only checks it is a positive safe integer (`markets.ts:381,396,509-511`). It has **seven live production callers**: `markets.ts:126` (finished goods, catalog price), `:529` (spot, engine quote), `:1005` (forage, catalog×RFV), `logistics.ts:858` (elevator, graded quote), `market-channels.ts:549` (direct, graded quote), `advanced-systems.ts:529` (negotiation, agreed engine-bounded price), `perennial-blocks.ts:485`, `marketing-contracts.ts:788`. Each happens to derive a price from state, but the safety is convention repeated at every site, not an engine guarantee. A new or careless caller can mint cash with `priceCentsPerUnit = 10^9` while the inventory book value stays tiny.
- The public API re-exports `sellSpotLot` (`src/farmbench/public/engine.ts:814-815`, `src/farmbench/public/engine-markets.ts:62-63`), widening the surface that can call it with an arbitrary price.
- NAV cannot detect the mint: because `crop_sales` is a ledger credit balancing the inflated cash debit, `assertLedgerBalanced` and the cash equality check both pass; NAV rises with cash even though the asset conversion was overpaid. The only true guard is the caller's quote derivation.

## How to fix

- Change `sellSpotLot` to take a `priceSource: 'market' | 'catalog' | 'agreed'` plus the state/catalog context and compute the per-unit price internally (or accept a `quotedPriceCents` and assert it equals `counterpartySalePriceCents`/catalog quote within tolerance). Fail closed on mismatch.
- Narrow the public re-export surface or mark the low-level primitive as internal so agent-facing code must go through a quoting tool.
- Add a seeded adversarial test that attempts a sale at an inflated price through every `sellSpotLot` caller and asserts rejection or a bounded quote.

## Evidence

Source-verified: `engine/markets.ts:376-512` (definition, validation, ledger, cash) and all live callers listed above; `engine/market-sale-paths.ts:109-192`; `engine/state/invariants.ts:696-701`; `engine/scoring.ts:372,476-482,497-512`; `public/engine.ts:814-815`, `public/engine-markets.ts:62-63`; `runner/dispatcher.ts:1368-1388` (state commit). Ledger/cash equality is exercised every tick; no probe was used to attempt a price mint. [[lat.md/invariants]] [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
