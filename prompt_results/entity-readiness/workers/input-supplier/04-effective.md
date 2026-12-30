# Stage 4 — Spatial and setback interaction

## Scope

Input purchases and terms must read this standing rather than a caller label. Verify the
interaction tool uses the neighbour's `distance_km`, `bearing`, `sensitive_crop` or
`water_body` flags where the documented seam requires them (drift, water setback,
donation or lease notice).

## Determination

**Not applicable to `input_supplier` by design** (and the standing half is verified in
stage 3). The input supplier counterparty is a reputation/catalog record, not a
neighbour entity:

- `src/farmbench/catalog/data/community/neighbours.json` contains 7 neighbours
  (`neighbour-hansen`, `neighbour-orchard`, `neighbour-apiary`, `neighbour-creek`,
  `neighbour-town`, `neighbour-foodbank`, `neighbour-coop`); none is an input supplier.
- Spatial flags (`distanceKm`, `bearing`, `sensitiveCrop`, `waterBody`) live on
  `state.neighbours` and are consumed only by the neighbour interaction paths
  (`trade_with_neighbour`, drift/water setbacks, donation/lease notices). Supplier
  records (`supplier_policies`) carry no spatial fields (`InputSupplierPolicySchema`,
  `src/farmbench/catalog/products.ts:106`).
- No input-supplier tool reads a neighbour distance/bearing/flag. `order_input` and
  `inputMarketQuote` read the supplier's persisted reputation score, never a caller
  label.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Supplier is not a neighbour | confirmed (no supplier in `neighbours.json`) | `source-verified` |
| Spatial flags exist on neighbour seam only | confirmed (`neighbours[].distanceKm/bearing/sensitiveCrop/waterBody`) | `source-verified` |
| Input term reads persisted standing, not caller label | confirmed (`inputMarketQuote`, `placeInputOrder` compute from `getInputSupplierReputationScore`) | `source-verified` |
| Any supplier interaction reads `distance_km`/`bearing`/flags | none | `source-verified` |

## Verdict

**Pass as standing-dependent / N/A as spatial** (source-verified). Any spatial flag
requirement belongs to the neighbour entities (`neighbour-creek`, `neighbour-orchard`,
`neighbour-town`, …), not the input supplier. No finding.
