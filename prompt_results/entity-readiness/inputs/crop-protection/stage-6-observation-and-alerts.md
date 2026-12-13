# Stage 6: Observation and alerts

Entities `crop protection SKUs`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Inventory | `get_inventory` paged read; `pendingInputs` lists undelivered orders (`lat.md/tools.md#Observations`). | source-verified |
| Label view | `get_crop_protection_label` publishes the label table with stage ladder and REI override modes (`src/farmbench/tools/registry/w3-read-tools.ts:224-260`). | source-verified |
| Resistance/carryover | Field status publishes persisted same-mode resistance, last spray and carryover alerts (`src/farmbench/engine/agronomy.ts#fieldMoaResistance`; `src/farmbench/engine/application-constraints.ts#weedLadderCostOrdering`, `#scoutingVisibleResistance`). | source-verified |
| Scouting | `scout_field` publishes cost-ordered weed ladders and visible resistance without charging weed tool cost (`lat.md/crops.md`; `src/farmbench/engine/application-constraints.ts`). | source-verified |
| Alert hints | All hints are normalised against the provider-visible registry (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`). | source-verified |
| Label-by-crop index | `CROP_PROTECTION_LABELS_BY_CROP` is built from `label.crops`, but no label row defines `crops` (`src/farmbench/engine/application-constraints.ts:696-785`), so `labeledProtectionProductsForCrop` always returns `[]` (`:787-790`) and the observation falls back to an empty product id (`src/farmbench/engine/observe.ts:339`). | source-verified |

## Trace

- Public reads: `get_inventory`, `get_crop_protection_label`, `get_field_status`, `scout_field`, `get_observation`.
- Producers: label table (`src/farmbench/engine/application-constraints.ts:696-769`), resistance views (`src/farmbench/engine/agronomy.ts#fieldMoaResistance`), alerts (`src/farmbench/engine/observe-alerts.ts`).
- Persisted source: inventory lots, resistance stamps, residues, scouting history.

## Findings

- **PRO-4 (Low):** the label-by-crop index is empty because no label declares `crops`, so the crop-scoped label readout in `observe.ts:339` always resolves to no product (`src/farmbench/engine/application-constraints.ts:771-790`).
- **PRO-6 (Low):** expiry is not engine-backed; only an `EXPIRED` lot id triggers it and a caller override waives it (`src/farmbench/tools/registry-work-orders.ts:1914-1916, 2010-2024`).

## Stage verdict

**Partial.** Inventory, labels, resistance and scouting are disclosed, but one label readout is permanently empty and expiry is caller-driven.
