# Stage 4 — Bulk inputs

Trace `order_input` for fertilizer and chemicals: quantity aliases, supplier bulk
discounts, stock caps, partial fills, delivery scheduling, prepaid/inventory
settlement.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `order_input` (`inputs.ts:154`) |
| Reachable | Pass (source) | Phase `M/A/E`; catalog product + supplier |
| Executed | Pass (source) | `placeInputOrder` (`input-market.ts:595`) |
| Effective | **Partial** | Bulk discount only when the supplier publishes tiers |
| Observable/recoverable | Pass (source) | `discountCents`, `grossCostCents`, `PARTIAL_FILL` |
| Settled/durable | Pass (source) | Prepaid → inventory on delivery (`input-market.ts:1076`) |
| Repeatable/economical | Not re-probed | — |

## Trace

- **Tool/schema.** `product|item`, `quantity|qty`, `supplier|supplier_id`, seed-lot
  and refuge keys (`inputs.ts:165-364`).
- **Handler.** Tier selection `[...supplier.bulk_discounts].reverse().find(qty >= minimum_units)`
  (`input-market.ts:669`); discount via `bulkDiscountCents` (`input-market.ts:259`);
  only when `fulfillable >= tier.minimum_units` (`input-market.ts:804`).
- **Engine mutation.** Cost = gross − discount (`input-market.ts:831`); scheduled
  delivery; prepaid/cash posting (920).
- **Scheduler/Night caller.** `deliverDueInputOrders` (`market-system.ts:861`).
- **Persisted state/invariants.** Scheduled item amount and quantity.
- **Observation/alert.** Result echoes `grossCostCents`, `discountCents`,
  `unitPriceCents`.
- **Ledger/NAV.** Prepaid then inventory at the discounted cost.
- **Source symbols.** `bulkDiscountCents`, `placeInputOrder`, `INPUT_STOCK_CAPS`.
- **Evidence class:** source-verified.

## Finding

**IB-03 (Medium -> Low, enhancement pass).** In
`src/farmbench/catalog/data/products/manifest.json`, `chemical_dealer`
(line 80) and `fuel_terminal` (line 100) are declared with `"bulk_discounts": []`
(lines 84, 104). Chemicals come from `chemical_dealer`
(`catalog/data/products/crop_protection.json:11+`) and diesel from
`fuel_terminal` (`catalog/data/products/fuel.json:11`). So bulk chemical and bulk
diesel purchases through `order_input` from these suppliers earn **no supplier
bulk discount**. Yard `refuel` has its own 2%/5% tiers (`fuel-pricing.ts:15-18`),
and the co-op publishes 4%/7%/10% tiers and also supplies `crop_protection` and
`fertilizer` (`manifest.json:49-74`), so the family-wide edge is not dead - the
gap is a specialist-supplier catalog inconsistency. Severity corrected from
Medium to Low. Fix and regressions in
[findings-and-fixes.md](findings-and-fixes.md).

Stage verdict: **partial**.
