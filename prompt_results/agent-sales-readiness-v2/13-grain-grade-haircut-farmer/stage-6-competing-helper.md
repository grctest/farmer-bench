# Stage 6 — Competing helper

Check: Prove whether the second grade helper is dead code; record its live-caller chain or its absence.

## Finding: dead helper, confirmed
 `gradeDiscountFromPriceCents` is defined at `src/farmbench/engine/market-sale-paths.ts:145-151`; `gradeDiscountCents` at `:154` is only an alias of it. A full source scan of `src/farmbench/**/*.ts` finds no call to either name outside those two declaration lines. The live chain is the other helper: `GRADE_DISCOUNTS` (`grade-discounts.ts:21`) -> `qualityAdjustedPriceCents` (`market-sale-paths.ts:158`) -> `settledLotPriceCents` (`:215`) -> `spotQuoteForLot` (`src/farmbench/engine/markets.ts:763`) -> `sell_spot` (`markets-tool-sell-spot.ts:522`) -> `sellSpotLot` (`markets.ts:794-928`) -> cash/ledger. A second chain runs through `marketing-contracts.ts:1142` and a third through `tools/registry/market-channels.ts:933` (settled price for channel offers).

### Why it matters
 [[lat.md/catalog-domains#Operations catalogs]] names the dead helper as the live authority; [[lat.md/enterprise-economics#Chains and sale paths]] correctly names the live one. An agent following the catalog-domain doc reads a function that is never executed. The `elevator.ts` same-name alias (`:306-316`) adds a unit trap: `gradeDiscountTableCents` returns a rate, while `gradeDiscountFromPriceCents` returns cents.

## How to fix
 Replace the stale doc citation with `qualityAdjustedPriceCents` and mark `gradeDiscountFromPriceCents` deprecated; if a cents-valued published helper is genuinely wanted, call it from `spotQuoteForLot` to expose `gradeDiscountCents` alongside `gradeAdjustedMarketPriceCents`.

## Evidence

Source-verified via the cited file/symbol pairs and live-caller chains. No runtime dispatcher probe was executed for this audit.
