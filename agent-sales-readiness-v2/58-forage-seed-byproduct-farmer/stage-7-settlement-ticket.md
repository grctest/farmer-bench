# Stage 7 — Settlement ticket

The agent needs to trace cash/receivable posting for hay and confirm there is no phantom seed/byproduct revenue. **Hay cash is real and balanced; the RFV-revalued book value and the sale cash use different bases and the result does not reconcile them.**

## What works

- `sell_forage` calls `sellSpotLot(state, lot.id, product, quantity, pricePerKg, clock, 0, quantity, 'Forage sale: ...')` (`src/farmbench/tools/registry/markets.ts:501-511`); `sellSpotLot` debits cash, credits the crop-sale account and reduces the lot's `valueCents`/quantity in one balanced mutation (`src/farmbench/engine/markets.ts#sellSpotLot`). [[lat.md/finance#Ledger]]
- The tool result reports `quantityKg`, `priceCentsPerKg` and `revenueCents` (`markets.ts:512-522`), so an agent can see the realized cash per unit.
- No seed or byproduct sale tool exists, so no phantom seed/byproduct revenue can be posted; `sell_product` requires a livestock category (`src/farmbench/tools/livestock/registry-livestock-sales.ts:231-232`) and `sell_forage` requires hay/silage (`markets.ts:439-445`). [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## What is broken or missing for an AI agent

- **F-01 — book and cash legs disagree.** The nightly lab step revalues the lot's book `valueCents` from the quality/moisture/salvage-discounted `valueCentsPerKg` (`src/farmbench/engine/forage.ts:371-385`), while `sellSpotLot` credits cash from the flat catalog price × RFV (`markets.ts:490-506`). `sellSpotLot` reduces book value by the lot's own (lower) per-kg value, so the same sale produces a book reduction and a cash credit that do not match.
- **F-01 — no reconciliation in the ticket.** The tool result has no `testedRfv`, `rfvFactor`, `bookValueCents`, `cashRevenueCents` or `bookCashDelta`, so an agent auditing `revenueCents` against `get_inventory` value changes cannot explain the difference. [[lat.md/crops#Crops and soil#Forage enterprise]]
- The `forage_byproduct_sale` artifact records only a flat `targetValueFlowCents: 1800`, so it cannot falsify a book/cash divergence.

## How to fix

1. Align the cash quote to the lot's revalued per-kg value (or apply the same factors to both) so book reduction and cash credit reconcile.
2. Return `testedRfv`, `rfvFactor`, `bookValueCents`, `cashRevenueCents` and `bookCashDeltaCents` in the sale result and assert reconciliation in a seeded test.
3. Extend the baseline scenario with a tested lot so the artifact measures the RFV premium rather than the flat catalog price.

## Evidence

Source-verified: `markets.ts:490-522`; `src/farmbench/engine/markets.ts#sellSpotLot`; `forage.ts:371-385,428-437`; `registry-livestock-sales.ts:231-232`; `docs/reference/scripted-year-baseline.json` `mechanicScenarios[forage_byproduct_sale]`. [[lat.md/finance#Ledger]] No fixed-seed probe result is available (F-07).
