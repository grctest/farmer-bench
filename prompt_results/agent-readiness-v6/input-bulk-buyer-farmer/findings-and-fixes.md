# Findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were
source-verified. Runtime not re-probed.

---

## IB-03 (Medium -> Low)

- **Severity:** Low (was Medium)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/catalog/data/products/manifest.json`
  (`chemical_dealer` at line 80 with `"bulk_discounts": []` at 84; `fuel_terminal`
  at 100 with `[]` at 104); consumed by
  `src/farmbench/engine/input-market.ts#placeInputOrder` (tier lookup at 669).
- **Why:** bulk chemical and bulk diesel buys through `order_input` receive no
  supplier bulk discount, so the "buy in bulk" edge is missing for two of the
  three input families the persona targets.
- **Exact fix:** publish realistic `bulk_discounts` tiers for `chemical_dealer`
  and `fuel_terminal` in `manifest.json` (e.g. 2% ≥ 500 units, 5% ≥ 1,000 units),
  mirroring the yard-fuel tiers, and validate them through the existing
  `products.ts:313` loop.
- **Positive regression:** order ≥ 1,000 units of a chemical from
  `chemical_dealer` → `discountCents > 0` and cost < gross.
- **Negative regression:** order 1 unit → `discountCents === 0`.

Re-verified: `manifest.json:80-88` (`chemical_dealer`, empty at 84) and `manifest.json:100-108` (`fuel_terminal`, empty at 104); tier selection at `src/farmbench/engine/input-market.ts:669-671` (source-verified).

Correction (severity and scope): the edge is not missing for two of the three families. `coop_standard` publishes 4%/7%/10% tiers at 10/25/50 units and also supplies `crop_protection` and `fertilizer` (`manifest.json:49-74`), and bulk diesel's primary yard path has its own 2%/5% tiers (`src/farmbench/engine/fuel-pricing.ts:15-18`). The gap is confined to orders routed through `chemical_dealer` and to `order_input` diesel from `fuel_terminal` - a catalog inconsistency, not a dead family-wide capability. The fix remains valid.

## IB-04

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/input-market.ts#placeInputOrder`
  (call at 770-774), `#macroCouplingReadout` (69-83),
  `#macroAdjustedUnitPriceCents` (119-142), `#MACRO_COUPLING_BETAS` (59-66).
- **Why:** `energyMovePct` is never passed (defaults to 0) and the readout hard-
  codes `energyMovePct: 0`, so the energy beta (diesel 0.6, fertilizer 0.25) never
  affects a quote. The agent's macro timing signal is one-legged.
- **Exact fix:** compute an energy move from `state.market` (or a published
  energy index) and pass it into `macroAdjustedUnitPriceCents` at line 770; return
  it from `macroCouplingReadout` instead of `0`.
- **Positive regression:** with a +10% energy move, a diesel index quote is
  higher than at 0%.
- **Negative regression:** with a 0% energy move, the quote is unchanged from today.

Re-verified: `macroAdjustedUnitPriceCents` is called with three arguments at `src/farmbench/engine/input-market.ts:770-774` (the fourth defaults to 0 at `123`), and `macroCouplingReadout` returns literal `energyMovePct: 0` at `81` (source-verified).

Correction (scope): the same omission exists in the shared diesel quoter `dieselQuoteCentsPerL` (`src/farmbench/engine/machinery.ts:1355-1359`), so the energy leg is dead for yard/`refuel` diesel as well, not only input orders.

Improved fix: there is no energy ticker in `state.market` today - `commodityReferenceMovePct` reads only corn, and the source comments say the energy leg has no on-farm ticker (`src/farmbench/engine/input-market.ts:94-98`, `759-761`). Add one persisted energy reference (a catalog-published index series or a diesel-versus-base move) and a single `macroMovesFor(state)` helper consumed by both `placeInputOrder` and `dieselQuoteCentsPerL`; change `macroCouplingReadout` to take the applied `energyMovePct` as an argument so the readout cannot diverge from the quote. Additional regression: the readout echoes exactly the energy move the quote used on both the input and diesel paths.

## IB-05

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS`
  (line 52), consumed at 112.
- **Why:** `input_delivery` is excluded from the payable wall. Because input orders
  are prepaid this is not a cash bug, but committed in-transit cash is then only
  visible through `inputMarketObservation.inputOrdersInTransitCents`, so an agent
  reading the obligations report can underestimate its committed cash.
- **Exact fix:** either add a non-payable "committed in-transit" line to the
  obligations report sourced from `inputOrdersInTransitCents`, or (if intended as
  a payable) add `input_delivery` to `PAYABLE_SCHEDULED_KINDS`.
- **Positive regression:** with a scheduled input delivery, the report shows the
  committed amount.
- **Negative regression:** with no scheduled input, the line is absent.

Re-verified: `PAYABLE_SCHEDULED_KINDS` at `src/farmbench/engine/finance/obligations-night.ts:52-57`, consumed at `112`; `input_delivery` is scheduled at `src/farmbench/engine/input-market.ts:906-919`; the in-transit helper is `1140-1144` (source-verified).

Fix assessment: needs improvement - the second alternative (adding `input_delivery` to `PAYABLE_SCHEDULED_KINDS`) would put an already-prepaid amount on the payable wall and double count it against `prepaid_expenses` (`input-market.ts:920-932`). Keep only the committed-in-transit line.

## IB-02 (resolved — do not re-report)

`inventoryCarryChargeNight` is wired into `createFinanceSystem`
(`finance-system.ts:200`) and posts a bounded daily carry debit under active
shocks. Confirmed at the current symbol; treat as resolved.

Re-verified: `src/farmbench/engine/finance-system.ts:64-113` (`INVENTORY_CARRY_RATE_PER_DAY = 0.0001`, cap 100,000 cents) and the call at `200` (source-verified).

## New findings (enhancement pass)

## NEW-01 - Medium - source-verified

**File/symbol:** `src/farmbench/engine/input-market.ts#placeInputOrder` (tier selection `669-671`; discount gate `803-811`).

**Why:** The supplier tier is chosen from the *requested* `quantity`, but the discount is then zeroed unless the *fulfilled* quantity reaches that same tier's minimum (`803-805`). There is no fallback to a lower published tier. A partial fill (supplier stock cap at `675-680`, shock rationing at `727-739`) can therefore drop an order that still qualifies for a lower tier to a zero discount. With `coop_standard`'s 10/25/50-unit tiers, an order of 50 units filled with 20 loses the 4% tier it would have earned on a straight 20-unit order.

**Exact fix:** After `fulfillable` is known, select the highest tier whose `minimum_units <= fulfillable` (e.g. `[...supplier.bulk_discounts].reverse().find((tier) => fulfillable >= tier.minimum_units)`), and use that tier for `bulkDiscountCents`. Keep the result echo of the applied tier so the agent sees why a partial fill changed the discount.

**Positive regression:** An order of 50 units partially filled with 20 still earns the 4% tier (`discountCents > 0`). **Negative regression:** A fill below the lowest tier minimum (9 units) earns no discount, and a full 50-unit fill still earns 10%.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 (IB-04, NEW-01) |
| Low | 2 (IB-03, IB-05) |

(Original summary: Medium 2 (IB-03, IB-04), Low 1 (IB-05). Enhancement pass: IB-03 corrected to Low; NEW-01 added at Medium.)

## Enhancement pass summary

| Finding | Disposition | Severity |
| --- | --- | --- |
| IB-03 | Corrected (severity Medium -> Low, scope narrowed) | Low |
| IB-04 | Confirmed (scope extended to diesel quote) | Medium |
| IB-05 | Confirmed (fix improved) | Low |
| IB-02 | Confirmed resolved | - |
| NEW-01 | New | Medium |

Counts: confirmed 3, corrected 1, invalidated 0, new 1. Runtime not re-probed; all dispositions are source-verified.
