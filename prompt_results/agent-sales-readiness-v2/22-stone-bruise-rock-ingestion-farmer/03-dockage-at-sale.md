# Stage 3 — Dockage at sale

**Question:** confirm the bruise dockage reduces the price actually paid for
root crops.

**Docs:** [[enterprise-economics#Enterprise economics#Chains and sale paths]],
[[marketing-channels#Marketing channels#Unit-aware crop sale routing]],
[[crops#Crops and soil#Engine-authoritative settlement]],
[[events-markets#Markets and risks#Markets and prices]].

## What works

The sale path is engine-quoted and rejects caller prices:

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` rejects any caller
  price alias with `INVALID_SALE`/`CALLER_PRICING_IGNORED` (lines 249–261)
  before settlement, and passes the engine quote as `priceIsStateDerived: true`
  (lines 769–784).
- `src/farmbench/engine/markets.ts#sellSpotLot` (line 932) resolves the
  authoritative quote and only honours a caller price when it is
  state-derived; otherwise the engine quote settles (lines 1032–1039).
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 476)
  makes the lot value a **cost basis**: `payable = min(lot value per unit,
  grade-adjusted market price)` (lines 686–708). So the stone-docked lot value
  reaches cash only while it is the lower of the two.
- Provider schemas filter caller price aliases: `REJECTED_PRICE_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts`, lines 752–762) is built from
  `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts`, lines 221–236),
  and `harvest_field` has no price key (`input-schema-fallbacks.ts`, lines
  374–381).

## What the probes show

Seed 1, `settledLotPriceCents` with a 1,200c market quote:

| lot | quantity | value | payable/unit | source |
|---|---|---|---|---|
| dry bean | 10,000 | 7,000,000 | 700 | lot-value |
| dry bean | 10,000 | 9,000,000 | 900 | lot-value |
| corn | 10,000 | 5,000,000 | 500 | lot-value |
| potato | 10,194 | 8,461,020 | 0 (`NO_CONTRACT`) | market-grade |

A stony dry-bean lot whose book value fell below the market pays the lower book
value, so the stone dock is real cash. A potato lot is refused outright without
a signed buyer contract (`NO_CONTRACT`, enabling tool `sign_forward_contract`),
so the dock is only reachable after that gate.

## What is broken

1. **The value dock is market-masked.** When the grade-adjusted market quote is
   below the lot value, the quote binds and the stone value dock has no cash
   effect. Only the quantity dock (Stage 2) always shows. This is correct
   `min()` behaviour but means "bruise dockage reduces price" is conditional,
   not guaranteed.
2. **On the default zoned path there is no dock at all** (Stage 6), so the sale
   question is moot for the opening farm: the lot is minted without stone
   dockage and sells on its un-docked value.
3. **The pre-sale sales slice never reaches the agent** (Stage 8): grade
   outcome, buyer terms and the lot quote with its `enablingTool` are pruned by
   the 900-char budget, so the agent cannot compare the dock before selling.

## Verdict

**PARTIAL.** Sale settlement is honest and anti-mint, but the stone value dock
is conditional on the market quote, and the default harvest never stamps it.

## Fix

- Keep `min()`, but stamp `stoneDockagePct` and `stoneDockageCents` on the lot
  and the settlement ticket so a masked dock is still attributable.
- Fix the zoned harvest wiring (F1) so the dock exists on the path agents play.
- Raise `SALES_SLICE_CHAR_BUDGET` so the lot quote and buyer terms are visible
  before the sale (F4).
