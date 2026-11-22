# Stage 7 — Caller-price rejection

Is a caller-supplied forecast price rejected in favour of the engine-derived close?

## Intent (docs)

[[lat.md/events-markets#Markets and prices]] says sales settle against inventory lots and seeded market prices. [[lat.md/validity#Exploits, metamorphic, and counterfactual]] requires adversarial probes that stop agents minting value. A forecast-led agent must not be able to assert its predicted price as the executed price; the engine quote should win.

## Reality (code)

**This is the one clean pass.** `sell_spot` (`src/farmbench/tools/registry/markets.ts:160-165`, `phase: 'E'`) checks `input['priceCents']` and, if present, returns:

```
code: 'INVALID_SALE', data: { field: 'priceCents', reason: 'spot price is engine-controlled' }
```
(`:185-194`). It then obtains the quote from `counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCrop)` (`:201-205`) and falls back to the catalog `base_price.amount_cents` only when the quote is non-positive (`:209-217`). `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:819-833`) derives `basePriceCents = marketPrice(state.market ?? createMarketState(), crop)` (`:824`), applies a buyer-reputation multiplier (`:828-832`) and never reads caller input. So the executed price is the state-derived close, adjusted by buyer standing — not a forecast or an assertion.

**Caller quantity is still caller-supplied** (`quantity`/`qty`, `:195-199`) and is checked against inventory, drying, shrink and delivery enforcement downstream (`:218-283`, settlement at `:520-546`); that is out of this audit's lens.

**Schema/handler mismatch.** The generated fallback table for `sell_spot` still lists `priceCents` among accepted keys (`src/farmbench/tools/input-schema-fallbacks.json`; merged via `fallbackArgKeysFor`, `input-schema-fallbacks.ts:239-247`). A native caller can therefore *discover* an argument the handler always rejects. The same table lists `priceCentsPerBu` and `salePriceCentsPerKg` in `COMMON_TOOL_ARG_KEYS` (`:99`, `:194`), so the contradiction is broader than one tool.

**Scope note.** This pass is verified for the documented spot path `sell_spot`. Other channels (`sign_marketing_contract`, `price_hta`, `sell_product`, direct/livestock sales) have their own contract- or catalog-derived prices and were not shown to accept a caller forecast price; they are outside the named suspect seam and are not claimed as either passing or failing here.

## Runtime evidence

No probe possible (Stage 1). The rejection branch and engine-quote derivation are static facts; a fixed-seed dispatcher probe with `priceCents` supplied would be the ideal confirmation but is blocked by the environment.

## Works / broken / missing

- **Works:** caller price is rejected with a precise result code; the executed spot price comes from `state.market` and buyer reputation.
- **Broken:** the generated schema advertises `priceCents`, inviting a call that can only fail.
- **Missing:** a regression test pairing schema keys with handler acceptance, and documentation that forecast prices are never executable.

## Fixes

See F-09 in [findings-and-fixes.md](findings-and-fixes.md).
