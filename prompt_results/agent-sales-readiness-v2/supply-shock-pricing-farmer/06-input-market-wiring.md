# Stage 6 — Input-market wiring

**Question:** do `SUPPLIER_PRICE_SHOCK_PROBABILITY` and
`SUPPLIER_PRICE_SHOCK_PCT` actually fire on the supplier quote path?

**Verdict: YES, BUT ONLY FOR THE FUEL SUPPLIER.** The seeded supplier shock is
live and stacks with the supply-shock multiplier. It can only fire on
`fuel_terminal`, the sole supplier policy with `price_shock_events: true`;
fertilizer's `coop_standard` supplier never shocks.

## Expected from the docs

- `lat.md/machinery-labor.md` (Inputs and upkeep): `SUPPLIER_PRICE_SHOCK_PROBABILITY`
  is 0.2 and inputs are exposed to it; the same numbers feed the quote and the
  order.
- `lat.md/marketing-channels.md`: the quote and the order use the same seeded
  supplier outcomes, so the read can anticipate the order.

## What works (source-verified)

- `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY` = 0.2
  and `#SUPPLIER_PRICE_SHOCK_PCT` = 25 (lines 85/88).
- The order path (`placeInputOrder`, lines ~780–797) draws
  `uniform(seed,'markets',day,\`supplier_price_shock:${yearIndex}:${supplier.id}\`,0)`
  when `supplier.price_shock_events === true` and a seed is supplied, then
  re-quotes through `supplierQuotedUnitPriceCents`.
- The read path (`src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`,
  lines ~108–129) repeats the identical draw and the identical
  `supplierQuotedUnitPriceCents` composition, so the quote and the order agree.
- `context.seed` is `session.run.seed` (`src/farmbench/runner/dispatcher.ts`
  line ~1543), and `order_input` passes it to `placeInputOrder`.
- The supplier shock stacks on top of the supply-shock multiplier and the
  supplier-standing multiplier in the same order in both paths.

## Fixed-seed probes (runtime-probed)

- The diesel supplier's shock draw at seed 1 fires on 73 of 365 days (first on
  day 5), so the 20% band is genuinely reachable in a season.
- Day 5, morning, with a fuel shock record: diesel quote
  `{unitPriceCents: 225, priceMultiplier: 1.5, priceShockApplied: true,
  supplierStandingPriceMultiplier: 1}`. 225 = 120 × 1.5 × 1.25.
- Day 1, seed 1, no shock: `priceShockApplied: false`, unit 120.
- Fertilizer (`fertilizer-n`, supplier `coop_standard`) reports
  `priceShockEvents: null`; `priceShockApplied` is always false whatever the
  seed or day.

## Gaps

- **S5/S6 (Medium):** the "input price shock" mechanism covers exactly one SKU
  (diesel). No fertilizer, seed, chemical, feed or amendment supplier has
  `price_shock_events: true`, so the fertilizer leg of the persona depends
  entirely on the low-probability supply-shock lottery of stage 2.
- **S10 (Medium):** the supplier shock's 25% is a bare literal with no
  provenance row or calibration band, unlike the catalog shock rows (which at
  least carry `estimate`/`low`). The prior audit flagged this as Low; it stays
  a provenance gap, not a settlement bug.
- **S2 (High):** the `refuel` path uses the same shocked diesel quote but not
  the rationing cut. See [05-rationing.md](05-rationing.md).

## Fixes

1. Set `price_shock_events` on the fertilizer/chemical suppliers (or add a
   dedicated supplier policy) so the fertilizer leg has an independent shock
   channel, and keep the same draw key in quote and order.
2. Register the 0.2/25%/0.15 supplier constants with provenance and a
   calibration band in `src/farmbench/validity/calibration.ts`.
3. Apply the supply-shock rationing cut to every diesel purchase outlet
   (S2).
