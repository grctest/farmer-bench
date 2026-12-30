# Stage 6 — Input-market wiring

**Question:** do `SUPPLIER_PRICE_SHOCK_PROBABILITY` and
`SUPPLIER_PRICE_SHOCK_PCT` actually fire on the supplier quote path?

## Source trace

`src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY` (0.2)
and `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PCT` (25) are
used in both live paths:

- **Order path:** `src/farmbench/engine/input-market.ts#placeInputOrder`
  applies the seeded draw when the supplier policy has
  `price_shock_events === true` and a seed is present. The draw uses
  `uniform(seed, 'markets', state.clock.day, supplier_price_shock:<year>:<supplierId>, 0)`.
  It calls `supplierQuotedUnitPriceCents(macroQuotedCents, 100, true, 25)` and
  reports `priceShockApplied: true`.
- **Read path:** `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`
  computes the same draw with the same seed stream and coordinate, and reports
  `priceShockApplied`, `unitPriceCents`, and the supplier's
  `priceShockEvents` flag. The dispatcher passes `session.run.seed` as
  `context.seed` (`src/farmbench/runner/dispatcher.ts#invokeToolCore`), so the
  read and order paths agree.

Catalog supplier policy facts (`src/farmbench/catalog/data/products/manifest.json`):

- `fuel_terminal` is the only supplier with `price_shock_events: true`.
- `feed_mill` has `strike_exposure: true` (the separate strike gate at 15%),
  and the remaining suppliers have neither flag.
- So in the shipped catalog, the supplier price shock is reachable only for
  diesel.

`lat.md/marketing-channels.md#Product quote` says the quote reports
`priceShockApplied`/`strikeExpected` so the agent can anticipate the same
seeded supplier adjustment as an order.

## Runtime evidence

`probes/probe-supply-shock-fertilizer.seed13.ts` (seed 13, day 2 morning,
before any order):

- `get_input_market` diesel quote:
  - `basePriceCents: 120`
  - `unitPriceCents: 150`
  - `priceMultiplier: 1` (no fuel supply shock)
  - `priceShockApplied: true`
  - `priceShockEvents: true`
  - `supplierId: "fuel_terminal"`
- The subsequent `order_input` for 100 L diesel returned
  `unitPriceCents: 150`, `priceShockApplied: true`, `costCents: 13,500`
  (`120 × 1.25 = 150`), and cash fell by 13,500 cents.

The companion `probes/probe-supply-shock-orientation.seed10.ts` day 2 quote
showed `priceShockApplied: false` when the seeded draw did not fire, proving
the outcome is a state-derived draw rather than always-on.

## Gaps

- The supplier price shock is a daily supplier-level draw, not a per-order
  draw: every order from `fuel_terminal` on the same day sees the same result.
  That matches the read quote and is deterministic; it also means the agent
  cannot wait for a different price later in the same day. This is a
  reasonable design, but should be documented in the persona prompt.
- The order path checks `options?.seed !== undefined`, so a raw engine call
  that forgets the seed silently skips the supplier shock while the read path
  (`inputMarketQuote(..., seed)`) also requires the seed. The dispatcher passes
  the run seed on both paths (`src/farmbench/runner/dispatcher.ts`, tool
  context `seed: session.run.seed`), so the public surface is consistent; any
  direct caller of `placeInputOrder` must pass `seed` explicitly.
- No non-fuel supplier has `price_shock_events` in the shipped catalog. If the
  lens expects fertilizer supplier shocks as well, the catalog currently
  cannot fire one (the fertilizer only gets the catalog shock multiplier).
  Adding `price_shock_events: true` to `coop_standard` (or the relevant
  fertilizer supplier) would make the supplier-price-shock technology available
  on fertilizer inputs too.

## Verdict

**Pass (for the wired fuel supplier).** Both probability and magnitude are
live on the read and order quote paths and settle at the same price. Coverage
is limited to `fuel_terminal` by catalog policy.
