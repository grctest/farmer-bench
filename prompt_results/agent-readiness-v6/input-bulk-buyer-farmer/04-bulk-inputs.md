# 65 Stage 4 — Bulk inputs (fertilizer, chemicals via `order_input`)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `order_input` M/A/E inputs; `product\|item`, `quantity\|qty`, `supplier\|supplier_id`, `deliveryDay` | `tools/registry/inputs.ts:158-418` |
| Registration | Single entry (see 64-02 for schema-parity caveat) | `inputs.ts#inputsToolEntries` |
| Handler | Catalog product/supplier lookup; forwards to `placeInputOrder` with session seed | `inputs.ts:173-418` |
| Mutation | Tier: last `bulk_discounts` row with `quantity ≥ minimum_units`; discount applies only if `fulfillable ≥ tier.minimum_units`, amount `bulkDiscountCents(unit, fulfillable, min, bps/10000)`; prepaid posting; scheduled next-morning/lead delivery | `engine/input-market.ts:652-654,786-794,242-250,903-915` |
| Night caller | Market-system morning delivery (64-02) | `engine/market-system.ts:853` |
| State | `INPUT_STOCK_CAPS` per category (fertilizer 1,000,000; crop_protection 50,000; fuel 50,000…) — per-order (64-05) | `input-market.ts#INPUT_STOCK_CAPS:257` |
| Observation | Quote publishes supplier `bulkDiscounts[]` + `discountCents` at cap tier; order result `discountCents, unitPriceCents, fulfilledQuantity` | `market-input-quote.ts:89-100`; `input-market.ts:980-999` |
| Ledger/NAV | Prepaid at net (post-discount) cost; inventory at same amount on delivery | as above |
| Evidence class | source-verified | — |
| Gate verdict | **Partial — IB-03 confirmed** | below |

## IB-03 (still open, source-verified)

`src/farmbench/catalog/data/products/manifest.json`:
- `coop_standard:61-74` tiers: 10u→400bps, 25u→700bps, 50u→1000bps
  (categories include seed/fertilizer/crop_protection/feed…).
- `chemical_dealer:80-88` `bulk_discounts: []` — sole default supplier for
  all `crop_protection` SKUs (`catalog/data/products/crop_protection.json`).
- `fuel_terminal:100-108` `bulk_discounts: []` — sole `fuel` supplier.

Consequences: default-supplier chemical orders **never** earn a bulk discount
(`tier===undefined → discountCents=0`). Workaround exists for chemicals only:
caller may pass `supplier:'coop_standard'` (its categories include
crop_protection) — discoverable only by reading the catalog, not from the
quote for the default supplier. For diesel via `order_input` there is **no**
workaround: fuel_terminal is the only fuel policy, tier always undefined;
bulk diesel economics exist only on the separate `refuel` path (03) — two
diesel doors with different tier rules (see 65-M4).

## Exact-threshold discount loss (new, source-verified arithmetic)

Neutral standing fill ≈90% (64-02). Tier gate uses fulfillable:
order 25 fertilizer from coop → tier row 25u/700bps selected by quantity,
but fulfillable = round(25×0.9)=23 (inputAvailability rounding) <25 →
`discountCents=0`. Order 50 → fulfillable 45 <50 → falls to… tier selected
remains 50u row, gate fails → 0 (not the 25u row). Bulk discount at the
published threshold is thus unreachable at neutral standing; agent must
over-order ~11%+ and hope fulfillable crosses. Quote `discountCents` uses
cap-tier math and does not warn about this.

## Gates

- **Exposed: Partial** — tiers published per supplier in quotes, but default
  chemical/fuel quotes publish empty arrays without explanation.
- **Reachable: Pass** (coop workaround for chemicals; none for diesel-input).
- **Executed: Partial** — discount executes when fulfillable crosses tier.
- **Effective: Partial** — bulk economics work for fertilizer/feed/seed via
  coop above thresholds+margin; chemicals-default and diesel-input never.
- **Observable: Partial** — result shows discountCents=0 without reason field
  (`tierUnmet` not reported).
- **Settled: Pass.** **Repeatable: Partial** (threshold trap repeats).

Findings → **65-M1 (IB-03)**, **65-M3** (threshold gate), **65-M4** (diesel doors).
