# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied shocked price rejected in favour of the
engine-derived quote?

## Source trace

- **Input orders:** `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`
  wraps `order_input` with `inputActionSchema`. The schema admits legacy price
  keys as read-only argument aliases, but `src/farmbench/engine/input-market.ts#placeInputOrder`
  never reads a price argument. It computes the quote from catalog base price
  × supply-shock multiplier × macro terms × supplier standing × seeded
  supplier shock. `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs`
  scans `REJECTED_PRICE_ARG_KEYS` and appends any attempted alias to
  `data.ignoredArgs` (the dispatcher-level honesty guard).
- **Output sales:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
  checks `attemptedSpotPriceArgs(input)` before any quote or ledger write; a
  caller-supplied price returns `code: "INVALID_SALE"`,
  `rejectionCode: "CALLER_PRICING_IGNORED"` and does not move cash or
  inventory. `src/farmbench/engine/markets.ts#sellSpotLot` also settles the
  authoritative quote even if a caller-supplied value is present.
- `REJECTED_PRICE_ARG_KEYS` and `PRICE_ARGS_USED_BY_TOOL` live in
  `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`
  and `#PRICE_ARGS_USED_BY_TOOL`.

`lat.md/events-markets.md#Markets and prices` and
`lat.md/tools.md#Tool contracts and perception` describe the same rule: engine
state is the price authority; caller price aliases cannot move settlement.

## Runtime evidence

`probes/probe-supply-shock-full-year.seed10.ts`, day 2 morning during the 1.5× fuel
shock:

- `order_input({ product: "diesel", quantity: 1000, priceCents: 1 })`
  returned `code: "PARTIAL_FILL"`, `unitPriceCents: 180`,
  `priceMultiplier: 1.5`, `ignoredArgs: ["priceCents"]`, and a real cash drop
  of `97,200` cents (1,000 L requested, 540 L filled after the 60% ration and
  standing; the 1-cent caller price did not apply).
- `sell_spot({ crop: "corn", lotId: "L-SHOCK-CORN", quantity: 500, priceCents: 999999 })`
  returned `code: "INVALID_SALE"` with zero cash delta while the fuel shock was
  active. The engine quote was not replaced by the forged value.
- A real corn sale (without a caller price) settles at the engine quote (see
  [08-settlement-and-evidence.md](08-settlement-and-evidence.md)); the fuel
  shock does not inflate corn.

## Verdict

**Pass.** Caller-supplied shocked prices are ignored on input orders (with
`ignoredArgs` echoed) and rejected outright on spot sales before any cash
movement. The engine-derived quote is the only settlement authority.
