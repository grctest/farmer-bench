# Stage 4 — Forage sale

The agent calls `sell_forage` through the dispatcher and needs the engine-derived quote to be authoritative with caller prices rejected. **This stage works: the tool is registered, settled into cash and prices from the catalog × tested RFV, ignoring any caller mark.**

## What works

- `sell_forage` is a registered markets entry (`src/farmbench/tools/registry/markets.ts:430-435`, order 51.9, phase `M/A/E`) assembled via `marketsToolEntries` and dispatched by `invokeToolCore`; markets is a dry-run domain, so the sale can be previewed on cloned state. [[lat.md/tool-domains#Tool domains#Registry groups]]
- Product validation restricts sales to `hay`/`silage` (`markets.ts:438-445`), quantity must be positive and available (`:446-477`), and a lien guard prevents selling collateral (`:479-489`).
- The quote is derived from the catalog product base price (`:490-494`) times the inventory lot's tested RFV factor (`:496-500`); no `priceCents` argument is read from `input`, so a hostile caller price cannot mint cash. [[lat.md/tool-domains#Tool domains#Result codes]]
- Settlement calls `sellSpotLot` with the engine price (`:501-511`), which posts a balanced cash/custom-work-sale ledger and debits the lot quantity (`src/farmbench/engine/markets.ts#sellSpotLot`). The tool result reports `priceCentsPerKg` and `revenueCents` (`markets.ts:512-522`).
- The committed `forage_byproduct_sale` scenario records `sell_forage: OK` with `targetAccount: cash`, `targetValueFlowCents: 1800` and `ledgerBalanced: true` in `docs/reference/scripted-year-baseline.json`. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-01 — the authoritative quote uses the wrong basis** (stage 3): catalog base × RFV ignores the quality/moisture/salvage factors already baked into the lot's book value, so the "engine-derived" price is not the lot's engine-derived value.
- **F-04 — no pre-sale quote in observation.** An agent must call `sell_forage` (or a dry-run) to learn `priceCentsPerKg`; the opportunity slice carries no lot quote or RFV.
- **F-01 — no reconciliation fields.** The result does not show `testedRfv`, `rfvFactor` or `bookValueCents`, so an agent cannot verify that RFV changed cash rather than book.
- Seed and byproduct ids passed to this tool return `VALIDATION_ERROR` with `reason: 'product must be hay or silage'` (`markets.ts:439-445`) rather than a `NOT_SELLABLE`/redirect that names the buy-only contract (stages 5–6).

## How to fix

1. Reconcile the quote basis with the lot's revalued book value (F-01) and add the reconciliation fields to the result.
2. Publish a `sell_forage` dry-run preview (lot id, RFV, quote, revenue) in the observation forage slice.
3. Return an explicit `NOT_SELLABLE` with a redirect for seed/byproduct ids so the agent learns the contract boundary in one call.

## Evidence

Source-verified: `markets.ts:430-522`; `src/farmbench/engine/markets.ts#sellSpotLot`; `registry.ts:64,147` + `dispatcher.ts#invokeToolCore` (`:881`); `docs/reference/scripted-year-baseline.json` `mechanicScenarios[forage_byproduct_sale]`. [[lat.md/tool-domains#Tool domains#Registry groups]] No fixed-seed probe result is available (F-07).
