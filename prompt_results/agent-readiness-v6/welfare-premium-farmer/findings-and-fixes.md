# Findings and fixes - welfare-premium-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| WP-09 | Medium | Poultry are charged the stale-bedding health debit twice (generic care penalty plus a poultry-specific penalty), while mammals are charged once. | **source-verified**: `src/farmbench/engine/livestock-tick.ts:567` computes `beddingCarePenalty` for every species and adds it to `carePenalty` (line 579); `adjustedHealthPct` (lines 375-388) additionally adds `0.25` when `beddingShort && (layer||broiler)`. | Either drop the poultry-specific addend in `adjustedHealthPct` (the generic path now covers all species) or exclude bedding from `carePenalty` for poultry and keep one authority. | Positive: a layer and a cow with equally stale bedding lose the same 0.25/day. Negative: current code loses 0.5/day for the layer. |
| WP-08 | Low (status changed) | The prior "bedding scored only for poultry" finding does **not** reproduce: current `advanceHerdForTick` charges stale bedding for every species. | **source-verified**: `beddingStalenessPenaltyPerDay` call at `livestock-tick.ts:567` has no species check. | Close WP-08 as resolved-by-generic-path; track the remaining poultry double count as WP-09. | Positive: mammal care age affects health. Negative: a species check reappears and mammals stop losing condition. |

## Resolved items re-checked (not re-reported)

- WP-01: care feed is inventory-backed and posts a balanced ledger entry; repeated `husbandry_task task=feed` without a lot is rejected; `livestockSaleGate` and `settledLotPriceCents` are live (stages 2 and 6).
- WP-03: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` is the single floor; `DELIVERY_WELFARE_FLOOR` is no longer a local duplicate.
