# Stage 4: Forage sale — The forage-seed-byproduct farmer

**Stage verdict: works-with-gap.** `sell_forage` is exposed and settles from the engine quote; a caller price is ignored but not reported as ignored.

## Intent from the design docs
`lat.md/marketing-channels.md` and `lat.md/enterprise-economics.md#Chains and sale paths` require an authoritative quote and an explicit rejection of caller prices.

## What the current source actually does
- **runtime-probed:** `sell_forage {product:"hay", lotId:"HAY-LOW", quantityKg:100, priceCents:999999}` -> OK at 14c/kg, cash +1,400; a second sale with `priceCents:1` -> OK at 22c/kg, cash +2,200. Neither result contains `ignoredArgs`.
- **source-verified:** `src/farmbench/tools/registry/markets.ts:519-647` never reads a caller price argument; contrast `sell_product` at `:684-686`, which echoes `FINISHED_GOOD_PRICE_ARGS` via `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`.
- **runtime-probed:** an invalid product (`lotId` only, no `product:"hay"|"silage"`) is rejected `VALIDATION_ERROR` with reason `product must be hay or silage`, so the product gate is live.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe58b.ts`
- Seed: `1`
- Observed ledger delta: cash +1,400 / +2,200 despite forged prices; no ignoredArgs echo
- Source symbols inspected: `src/farmbench/tools/registry/markets.ts#sell_forage`, `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
