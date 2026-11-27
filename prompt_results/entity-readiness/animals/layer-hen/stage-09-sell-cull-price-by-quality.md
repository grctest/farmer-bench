# Stage 9 — When to sell or cull, and price by quality (layer)

Intent: spent hen at age ≥400 d, condition ≤2 or health <70; 150¢/head; months-late cap 12; no caller override.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Cull thresholds | source-verified | `livestock-cohorts.ts#cullClassForHerd:1383-1398`: `spent = age>=400 || condition<=2 || health<70`; `monthsLate = min(12, max(0, floor((age-400)/60)))`. |
| Sale gate | source-verified | `livestock-sale-gate.ts#livestockSaleGate:274+`; checks standstill/quarantine/withdrawal/maturity from state (`360-411`). |
| 150¢/head | source-verified | `products/livestock.json` `spent-hens` 150 cents/head. |
| Grade/price from state | source-verified | sale handlers ignore caller price aliases (`markets.ts:114-116`), use catalog price + persisted grade. |

## Works
Cull class is derived from persisted age/condition/health; price is catalog/state-based; too-early cull forfeits lay and too-late incurs `monthsLate`.

## Broken / missing
No dedicated "spent-hen sale" tool id was confirmed; culling flows through the generic livestock sale/cull path. Dispatcher reachability **not re-probed**.

## Fix
Expose `cullClass`, `monthsLate` and `spentHenQuoteCents` in `buildObservation` so the agent can decide without reading source.

**Regression:** positive age 400 → `spent_hen`, quote 150¢; negative age 399 & healthy → `prime`, sale of spent-hen product rejected.
