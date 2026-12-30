# Stage 5 — Rationing

**Question:** does `rationedSupplyQuantity` constrain availability, and does that
reach a purchase or sale decision?

## Source trace

`src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` is called from:

- `src/farmbench/engine/input-market.ts#placeInputOrder` (the settlement path)
  — `fulfillable = floor(rationed.availableQuantity)` caps the order, charges
  only the fulfilled quantity, and returns `PARTIAL_FILL` when the cap bites.
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (the
  read path) — publishes `available` and `rationingPct` from the same helper.
- `src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure` —
  reduces already-scheduled input/fuel deliveries and refunds the prepaid
  difference when a *new* shock starts. (The helper returns early when
  `started.length === 0`, so it does not re-run on shock expiry; see F7.)

Tightest-cap selection is in
`src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct`; substitutes are
collected by `supplyShockSubstitutes`.

## What works (no-substitute fuel shock)

Seed 10 (`probes/probe-supply-shock-full-year.seed10.ts`), day 2 morning:

- Shock `60%` ration, no substitutes → `get_input_market` reports
  `available: 27000` for diesel (50,000 stock × 0.9 standing × 0.6 ration).
- A 45,000 L order returned `code: "PARTIAL_FILL"`, `rationingPct: 60`,
  `requestedQuantity: 45000`, `fulfilledQuantity: 24408` (due to supplier
  standing 0.904 at that instant), `unitPriceCents: 180`,
  `costCents: 4,173,768`, and the cash ledger dropped by exactly
  `4,173,768` cents.
- The day-3 morning snapshot showed the delivered `L-PO-000022` lot with
  `quantity: 24408` and `valueCents: 4173768`; the unused 20,592 L was never
  charged.

This is a genuine purchase-decision effect: the agent cannot buy the requested
quantity and pays only for the fill.

## Defect F1 — substitute recovery mathematically cancels fertilizer rationing

`rationedSupplyQuantity` computes:

```ts
const recovery = substitutes.length > 0 ? (input.substituteRecoveryPct ?? 50) : 0;
const available =
  input.desiredQuantity * Math.min(1, input.rationingPct / 100 + recovery / 100);
```

The doc (`lat.md/events-markets.md#Supply shocks and competitors`) says
substitutes "recover a provisional 50% of a shortfall". The code instead adds
50 percentage points to the rationing cap, which for any cap ≥ 50% produces
`min(1, ≥1) = 1` — no shortfall at all. It also sets `substituteUsed: true`
whenever substitutes exist and recovery > 0, even if there is no shortfall.

`shock-fertilizer-spike` has `rationing_pct: 75` and
`substitutes: ["manure"]`. Probe `probes/probe-supply-shock-fertilizer.seed13.ts`
(seed 13, day 2 morning) confirms the cancellation:

- `get_input_market` shows `fertilizer-n` `unitPriceCents: 99`,
  `rationingPct: 75`, `available: 900000` (same as without the ration cap).
- A 10,000 lb `order_input` returned `fulfilledQuantity: 9000`,
  `rationingPct: 75`, `substituteUsed: true` — the 9,000 is only the
  supplier-standing 90% fill (`10,000 × 0.9`), not the 75% ration cap
  (`10,000 × 0.9 × 0.75 = 6,750`).
- So the fertilizer shock raises price 1.8× but does not ration availability
  at all, contrary to the shock's published `rationing_pct: 75` and the doc's
  shortfall claim.

**Exact fix** in `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`:

```ts
const baseAvailable = input.desiredQuantity * (input.rationingPct / 100);
const shortfall = input.desiredQuantity - baseAvailable;
const recovered = shortfall * (recovery / 100);
const availableQuantity = Math.min(input.desiredQuantity, baseAvailable + recovered);
const substituteUsed = substitutes.length > 0 && recovered > 0;
```

That makes 75% + 50%-of-shortfall recover 87.5% (a real 12.5% shortfall), and
keeps `substituteUsed` false when there is no shortfall. Add a unit test for
`rationingPct: 75, substitutes: ['manure']` asserting `availableQuantity` is
0.875 × desired and `shortfallQuantity` is > 0.

## Verdict

**Partial pass.** Fuel rationing is live and reaches a real purchase and cash
settlement. Fertilizer rationing is a no-op due to F1; the shock's published
75% cap is not enforced on either the read or order path.
