# Findings and fixes - input bulk-buyer farmer

Ranked, source-verified against current `src/farmbench`. No runtime probe.

Counts: **Critical 0, High 1, Medium 3, Low 4**.

Prior-review note: IB-01 (shocks in standard) and IB-02 (inventory carry wired into the finance Night) were re-checked and hold (`src/farmbench/engine/systems.ts:88-112`; `src/farmbench/engine/finance-system.ts:64-113`, `:200`). IB-03 is **not** reproduced: `chemical_dealer` and `fuel_terminal` now publish non-empty `bulk_discounts` in `src/farmbench/catalog/data/products/manifest.json`. IB-04 and IB-05 are re-confirmed below as F-03 and F-07.

---

## High

### F-01 - Delivered and ordered diesel is ungraded, so machines refuse to burn restocked yard fuel

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/machinery-logistics.ts#refuel` grade refusal (`machinery-logistics.ts:1040-1075`), `#persistedFuelGrade` (`:1450-1475`); `src/farmbench/engine/machinery-system.ts#deliverDueFuel` (`machinery-system.ts:1140-1210`); `src/farmbench/engine/input-market.ts#deliverDueInputOrders` (`input-market.ts:1080-1100`); `src/farmbench/engine/scenario.ts:611`.
- Why: the only writer of `fuelGrade` on a diesel lot is the opening scenario (`fuelGrade: 'summer'`). Yard deliveries (`fuel_delivery`) and diesel bought through `order_input` are created as plain lots with no grade. `refuel` with a machine refuses to draw any ungraded lot, so after the opening graded stock is consumed the yard can never be used for machine refuelling again - the persona's "keep the yard tank full" strategy becomes a dead end, and a bulk winter blend cannot be obtained at all (only the elevator pump's caller-labelled winter purchase works).
- Exact fix: stamp `fuelGrade` (and contamination) on every diesel lot created by delivery, using the ordered grade (default summer, winter when the pump/order specifies it), and let `order_input`/`refuel` accept and persist a winter grade. Alternatively, make the yard refuel path settle grade from the delivery record rather than refusing.
- Positive regression: after burning the opening stock, a yard delivery of summer diesel can refuel a machine, and a winter delivery stamps `winterDiesel`.
- Negative regression: a truly ungraded legacy lot is still refused with `enablingTool: 'get_inventory'`, and no caller label can winterise summer stock.

---

## Medium

### F-02 - The winter-swap refuel charges fuel it never adds and stamps winter on a full summer tank

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/machinery-logistics.ts:936-950` (`winterSwap`, `fill`), `:986-1000` (pump tank write), `:1060-1090` (yard tank write and winter stamp).
- Why: when the tank is full, `winterSwap` charges `min(litres, capacity)` (pump) or draws up to that many litres from the yard, but writes `refuelTank(0, tankBefore, capacity) = tankBefore` - the tank contents are unchanged. It then sets `winterDiesel` and clears `coldStartRiskPct`, so a small purchase of winter stock grants full winter protection while the tank still holds summer fuel, and the purchased litres vanish.
- Exact fix: on a winter swap, drain or account for the existing load first (credit its value or track a blend) and add only the winter litres actually purchased; stamp winter only for the share that is genuinely winter. At minimum, do not charge litres that are not added.
- Positive regression: a 20 L winter swap on a full tank changes the tank by at most 20 L of accounted fuel and the winter stamp reflects the drawn share.
- Negative regression: a normal partial refuel still adds exactly `min(litres, space)`.

### F-03 - The energy leg of macro pricing never receives a move (IB-04)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` (`input-market.ts:119-143`), `#macroCouplingReadout` (`:69-86`); callers `src/farmbench/tools/registry/market-input-quote.ts:120-140`, `src/farmbench/engine/machinery.ts:1511-1522`, `src/farmbench/engine/input-market.ts:1006`.
- Why: `energyMovePct` defaults to 0 and no caller supplies it, so `MACRO_COUPLING_BETAS` energy terms (diesel 0.6, fertilizer 0.25, chemical 0.15) are inert and the readout advertises `energyMovePct: 0`. The "macro signal" the persona watches is half dead.
- Exact fix: derive an energy reference move from state (e.g. a diesel/energy index in `state.market`) and pass it at every call site and in the readout; if no energy ticker exists yet, remove the energy beta from the readout so the agent sees no phantom signal.
- Positive regression: an energy index move of +10% raises the diesel quote by the published 0.6 beta and the readout shows it.
- Negative regression: with no energy reference the quote equals today's value.

### F-04 - Delivered fuel is floored at the 120 c/L fallback, so a macro dip never lowers the bulk price

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (`fuel-pricing.ts:42-55`); `src/farmbench/tools/registry/machinery-logistics.ts:1300-1320`.
- Why: `baseCentsPerL = max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` discards a lower live quote. The persona's whole edge is buying on dips, but only upward moves (shocks) pass through. `scheduleFuelDelivery` also computes `discountCents = gross - cost` from a different base, so it can publish a negative discount.
- Exact fix: use `dieselCentsPerL` directly (keeping the fallback only when it is undefined), and compute `grossCents`/`discountCents` from the same base as `costCents`.
- Positive regression: a quote of 100 c/L delivers at a lower cost than at 120 c/L, and the reported discount is non-negative.
- Negative regression: a shock-raised quote still raises the delivered cost.

---

## Low

### F-05 - Pump refuel updates cash by subtraction

- Evidence class: source-verified.
- Exact location: `machinery-logistics.ts:1012-1020`.
- Why: `cashCents: state.finance.cashCents - costCents` persists any cash/ledger drift; the yard path also subtracts for the delivery ledger.
- Exact fix: `cashCents: accountBalanceCents(ledger, 'cash')` on both paths.
- Positive regression: cash equals the ledger cash balance after a pump refuel.
- Negative regression: an insufficient-funds call changes nothing.

### F-06 - The 2,000 L yard cap can be exceeded through `order_input` diesel

- Evidence class: source-verified.
- Exact location: `machinery-logistics.ts:1221-1232` (`pendingFuelLitres` counts only `fuel_delivery`), `:1390-1400`; `input-market.ts:1080-1100`.
- Why: diesel ordered through `order_input` arrives as an `input_delivery` lot that no yard-cap check counts, so on-hand yard diesel can pass 2,000 L.
- Exact fix: count all diesel lots and all inbound diesel (both delivery kinds) in the capacity check, and clamp/reject deliveries that would overflow.
- Positive regression: a yard at 1,900 L with 500 L inbound refuses a further 200 L order.
- Negative regression: a delivery within capacity still arrives.

### F-07 - `input_delivery` is absent from the payable wall (IB-05)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/finance/obligations-night.ts:57-62`, `:117-126`.
- Why: upcoming prepaid input deliveries never appear in `upcomingObligationItems`. Since they are prepaid this is arguably correct for a payable list, but the agent loses one-read visibility of large scheduled arrivals and must query `get_input_market` instead.
- Exact fix: either include `input_delivery` as informational rows labelled `prepaid` (no cash impact) or document the exclusion.
- Positive regression: a 30-day horizon lists the scheduled input delivery as prepaid with its amount.
- Negative regression: cash obligations are neither double-counted nor hidden.

### F-08 - Category caps bound one order, not on-hand plus incoming holdings

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts:274-286`, `:675-690`; `src/farmbench/tools/registry/market-input-quote.ts:135-150`.
- Why: repeated orders can hoard without limit while cash lasts, and `extendedSystems.inputMarket.stock` is one scalar shared across categories.
- Exact fix: reject or reduce an order that would push delivered plus in-transit quantity over the category cap.
- Positive regression: a second order above the cap is refused with `STOCK_CAP`.
- Negative regression: a first order under the cap behaves as today.

### F-08b - `order_input` declares `product_id` but reads only `product`/`item`

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/inputs.ts:169`; surface `src/farmbench/tools/input-schema-fallbacks.json`.
- Why: a canonical `productId` call fails `UNKNOWN_ID` even though the schema declares the key.
- Exact fix: read `product|item|productId|product_id`, or remove `product_id` from the surface.
- Positive regression: `{ productId: 'diesel', quantity: 100 }` orders successfully.
- Negative regression: an unknown id still returns `UNKNOWN_ID`.
