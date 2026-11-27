# Stage 7 — No-mint invariant

There is no transition observed on the live tool path where cash appears without inventory leaving — cash comes from `sellSpotLot`'s balanced postings and friction reduces it. But the engine primitive itself trusts its price argument, and the invariant checks only ledger/cash equality, so an inflated price through a public `sellSpotLot` caller would remain "balanced" and undetected.

## What works

- `sellSpotLot` (`engine/markets.ts:567-750`) validates positive safe amounts (`:587-613`), consumes the exact lot via `consumeInventoryQuantity` (`:623`), posts a `cash` debit and inventory/other-account credits (`:625-649`) and recomputes `finance.cashCents` from the ledger (`:618-622`).
- `assertLedger` enforces ledger-cash equality on every tick (`engine/state/invariants.ts`), and `computeNav` folds cash and inventory book values (`scoring.ts:371-546`), so mid-season minting would at least be observable as a cash/NAV jump if compared to book.
- Caller prices are rejected at the tool boundary (`markets-tool-sell-spot.ts:132-144`; `registry-livestock-sales.ts:215-227`), which is why the shipped surface is mint-safe. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- `docs/reference/scripted-year-baseline.json:57` marks the spot-sale scenario `ledgerBalanced:true`.

## What is broken or missing for an AI agent

- **`sellSpotLot` is a price-trusting primitive**: `grossRevenueCents = paidQuantity × priceCentsPerUnit` (`:610`) and no state-derived quote is enforced inside it. Public re-exports (`src/farmbench/public/engine.ts`, `public/engine-markets.ts`) expose it to callers outside the dispatcher. (F-04)
- All eight in-repo callers happen to derive a price, but nothing prevents a new caller from inflating revenue; the ledger stays balanced because the offset is inventory book value, so `assertLedger` cannot detect it. (F-04)
- No engine-level metamorphic relation asserts "cash delta ≤ engine quote × quantity" for a sale. [[lat.md/invariants]]

## How to fix

1. Compute or validate the price inside `sellSpotLot` from a declared state-derived source; narrow the public re-export.
2. Add an adversarial seeded test that attempts an inflated price through every caller (including the public API) and asserts no extra cash.
3. Add a metamorphic relation bounding cash delta by the engine quote for every sale tool.

## Evidence

`engine/markets.ts:567-750`; `markets-tool-sell-spot.ts:132-144,476-536`; `scoring.ts:371-546`; `docs/reference/scripted-year-baseline.json:47-74`; `src/farmbench/public/engine.ts`, `public/engine-markets.ts`. Probe unavailable (EIO); the invariant claim is source-verified, not runtime-probed.
