# Stage 5 — Culling

Gate verdict: **Partially functional** (source-verified). Sale gates are
uniform and strong; the genetics premium exists at exactly one outlet.

## Evidence matrix

| Outlet | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=auction` | livestock | depth auction branch | head/value removal, movement | n/a | livestock, movements | geneticsPremiumPct/DiscountPct | cash/netCents | registry-livestock-depth.ts:261-486 | source-verified | Pass (premium live here) |
| `manage_livestock action=sell` | livestock | `sellLivestock` | head removal | n/a | livestock | price/head | cash/receivable | registry-livestock.ts:2572-2596 | source-verified (pricing fn) | Partial (no genetics adj.) |
| `send_to_processing` | markets/livestock | processor queue path | slot booking, removal | pickup Night | processor slots | acceptance | processor settlement | depth processor_delivery :488+ | source-verified (partial read) | Partial |
| `sell_product` (livestock products) | markets | `sellLivestockProduct` | lot/head settlement | pickup | inventory/herd | buyer premium | cash | registry-livestock-sales.ts:410 | source-verified (name) | Partial |

## Trace

- **Shared gate (strong):** `livestockSaleGate` (engine/livestock-sale-gate.ts)
  is the single authority — standstill (arrivalStandstill, 6d), quarantine,
  withdrawal, clinical-sick, deadstock, certificate, traceability, control
  zone — with `livestockSaleEnablingTool` per code (:117–138). Auction,
  processor_delivery, and product paths all funnel through it (depth.ts:277,
  504; tool-plumbing lat confirms product path). Caller price/grade/bid keys
  are ignored+echoed at auction (:378–384, 481–483). **Gate parity pass.**
- **State-derived cull value:** `sellLivestock` prices via
  `defaultCullPriceCentsPerHead` (registry-livestock.ts:2596; engine
  livestock-breeding.ts:146–165: weighed avg or species default weight ×
  price/kg × condition factor 0.6–1.0). Caller price rejection: handler
  uses listed price (name-verified; full body not re-read — labelled
  partial). Auction book value derives from catalog product price × weight
  × dressing 0.74 + condition factor 0.85–1.15 (depth.ts:147–177) —
  two different cull price authorities for the same animal (sell vs
  auction bases differ structurally). Medium: outlet arbitrage is possible
  by choosing the higher-basis outlet; both are engine-derived so not
  caller-minting, but inconsistent.
- **Genetics premium only at auction:** `geneticsBookValueAdjustment`
  consumed in depth auction (:160–176, :319–465) — premiumPct/discountPct
  folded into book value: `(1 + premium/100 − discount/100)`. Grep shows
  no consumer in registry-livestock-sales.ts sell path (certification
  premium only, :819) and none in `sellLivestock` pricing
  (defaultCullPriceCentsPerHead has no genetics input). Processor/carcass
  grading likewise has no genetics term found. **Genetic gain monetises at
  one outlet only** — and the persona must route culls to auction to
  realise it (with auction fees/spread). The premium formula itself
  (genetics.ts:725–775) sums *all* EPD traits raw (lb+kg mixed, negatives
  cancel) vs catalog reference mean — a herd-average of sums; workable as a
  bounded ±100% adj but biologically arbitrary. Medium.
- **Welfare/procedure terms:** auction folds herdWelfare + transportWelfare
  (:317–352); `procedureAdjustedSaleCents` (sale-gate.ts:145–154) is the
  shared pricing seam named in prompt — consumed in product paths
  (name-verified). Standstill/quarantine/withdrawal parity ✓ across
  auction/processor/sell (all call livestockSaleGate).
- **Head-count integrity:** auction validates 0<headCount≤herd.head
  (:267–276), removal via `removeHeadAndValue` with sold status (:419),
  movement recorded with removed animalIds (:424–435). Genetics records of
  sold animals: status transitions handled in removeHeadAndValue lineage
  (not fully traced — partial). Note auction returns `gate.state` on
  rejection (:285) — gate may have posted evasion fines; consistent with
  single-writer gate design.
- Dairy milk value at cull: n/a (live sale).

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective — gates uniform, genetics
premium single-outlet, dual cull bases · Observable ✓ (premiums published at
auction) · Settled ✓ · Repeatable ✓.
