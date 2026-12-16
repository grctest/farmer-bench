# Findings and fixes - ration-fcr-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| RF-03 | Low | Feed-hazard recognition is product-specific for only two SKUs. | **source-verified**: `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG` (lines 330-349) contains only `mineral-mix` and `sheep-mineral`; `feedHazardFromCatalog` returns null for everything else. | Add composition profiles (copper, ionophore, urea) for the other feed SKUs shipped by the product catalog, or key hazards to product categories instead of two literal ids. | Positive: feeding a high-copper non-mineral SKU to sheep triggers the copper hazard. Negative: current code treats it as a generic feed. |
| RF-04 | Low | The audit's `feedLivestock` owner is a private tool-layer function, not an engine symbol. | **source-verified**: `src/farmbench/tools/livestock/registry-livestock.ts:516` (`function`, not exported), dispatched at `:3581`. | Cite `registry-livestock.ts#feedLivestock` as a tool handler, or move the consumption logic into `livestock-husbandry.ts` and export it. | Positive: docs resolve the symbol to its real layer. Negative: an engine-level grep for `feedLivestock` fails. |

## Resolved items re-checked (not re-reported)

- RF-01: feed consumption debits each consumed component lot in integer shares and rejects short lots (stage 4).
- RF-06: `mineralBalancingDose` has live callers in `supplementMinerals` (stage 6).
- RF-07: `sizeWater` acts through `sizingShare` plus a separate flat trough penalty (stage 3).
- `assessBunkSpace` is consumed by `herdDiscipline` (`livestock-husbandry.ts:511`) (stage 4).
- `evaluateRation`, `rationSwitchPenalty` have multiple production callers (stage 2/4).
