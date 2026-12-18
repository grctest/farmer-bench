# Stage 5 — Rationing

**Question:** does `rationedSupplyQuantity` constrain availability, and does
that reach a purchase or sale decision?

**Verdict: PARTIAL.** Fuel rationing reaches the `order_input` decision. The
fertilizer shock's rationing is cancelled by its own substitute recovery, and
the `refuel` yard-restock path bypasses rationing entirely. No sale is ever
rationed.

## Expected from the docs

- `lat.md/events-markets.md`: `supplyShockRationingPct` takes the tightest cap
  across active records; `rationedSupplyQuantity` "recovers a provisional 50%
  of a shortfall when substitutes are listed and reports both available and
  shortfall quantities, so a rationing notice names a real shortfall".
- `lat.md/marketing-channels.md`: the quote's availability uses the same capped
  stock, rationing and substitutes as the order path.

## What works (source-verified)

- `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` validates
  non-negative desired quantity and a [0, 100] cap, then returns
  `availableQuantity`, `shortfallQuantity` and `substituteUsed`.
- `src/farmbench/engine/input-market.ts#placeInputOrder` (lines ~728–750)
  resolves active shocks, the tightest cap and substitutes, floors the rationed
  result, and returns `STOCK_OUT` when zero or a `PARTIAL_FILL` order with the
  reduced quantity. `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`
  mirrors the math for the read.
- `src/farmbench/tools/registry/inputs.ts` (`order_input`) emits an
  `INPUT_ETA_REVISED` notice when a short fill has `rationingPct < 100` and
  names the active rationing shock through `activeRationingShock`.
- `src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure` reduces
  already-scheduled `input_delivery`/`fuel_delivery` quantities when a shock
  starts, posts a balanced cash/prepaid refund, and appends a once-keyed
  notice.

## Fixed-seed probes (runtime-probed)

- Fuel shock (60%, no substitutes):
  `rationedSupplyQuantity({desiredQuantity:100, rationingPct:60})` →
  `{availableQuantity: 60, shortfallQuantity: 40, substituteUsed: false}`.
  `order_input` diesel 1,000 units under the shock → `PARTIAL_FILL`,
  `fulfilledQuantity: 540`, `unitPriceCents: 180`, `rationingPct: 60`.
- Fertilizer shock (75%, substitutes `['manure']`):
  `rationedSupplyQuantity({desiredQuantity:100, rationingPct:75,
  substitutes:['manure']})` → `{availableQuantity: 100, shortfallQuantity: 0,
  substituteUsed: true}`. The order of 10 fertilizer units fulfils the same 9
  units as without the shock (the 9 comes from supplier standing 0.9, not
  rationing).
- **Bypass:** `refuel` with `{litres: 1000}` under the fuel shock returns
  `OK` and schedules a 1,000 L delivery at 185,250 cents; under `order_input`
  the same 1,000 L is cut to 540 L. Without a shock, `refuel` delivers 1,000 L
  at 128,250 cents and `order_input` fills 900 L at 120 c/L.
- Sale side: no rationing helper is called from
  `src/farmbench/engine/markets.ts#sellSpotLot` or
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## Gaps

- **S2 (High):** `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`
  → `orderYardFuel` (line ~1323) prices diesel with `dieselQuoteCentsPerL`
  (which applies the shock multiplier) but never consults
  `supplyShockRationingPct`/`rationedSupplyQuantity`. Rationing is therefore a
  soft constraint an agent can evade by buying the same fuel through `refuel`.
  The same bypass exists for the `pump` source (no rationing on the litres).
- **S3 (High):** the substitute formula adds recovery to the cap:
  `min(1, rationingPct/100 + recovery/100)`. With 75% and 50% that is 125%,
  clamped to 100%. The documented "50% of the shortfall" would be
  `0.75 + 0.25 × 0.5 = 87.5%`. The same cancellation hits the grid shock
  (50% + generator 50%). Only shocks with no substitutes (fuel, parts) can
  ration.
- **S6 (Medium):** rationing never reaches a product for `parts`, `grid`
  (the `electricity` product has `supplier_id: null`, so it cannot be ordered),
  or `broadband` (cap 0, no affected category). Those shocks are notice-only.
- **S18 (Low):** the cap ignores the product filter. See
  [03-shock-record.md](03-shock-record.md).

## Fixes

1. Route `refuel`'s yard restock and pump purchase through one shared
   `placeInputOrder`-style purchase helper (or at minimum apply the same
   `supplyShockRationingPct`/`rationedSupplyQuantity` cut) so a fuel shock binds
   every outlet (S2). Keep the delivery-fee ladder as a separate term.
2. Fix the substitute math to recover a share of the shortfall:
   `available = desired × (cap + (1 − cap) × recovery)` (S3). Add a unit test
   pinning 75% + 50% → 87.5%.
3. Give the grid shock a real power-system effect and the parts shock a repair
   lead-time effect, or remove those catalog rows (S6).
