# Stage 2 - Planting

Goal: `plant_intercrop` with field id and a closed companion id (`clover`, `vetch`, `cereal_rye`, plus shipped `oats_nurse`/`cover_mix`); one active companion per field, engine-priced seed cost, initial forage, rejection when a prior companion is still active; a direct mutation, not a field work order.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` order 151, phase `M/A/E` (`:23-45`) | source-verified |
| Closed ids | `INTERCROP_PROFILES` (`src/farmbench/engine/intercropping.ts:45-93`): clover, vetch, cereal_rye, oats_nurse, cover_mix; `isIntercropId` (`:96-98`); tool refuses unknown `UNKNOWN_PRODUCT` (`tools/registry/intercropping.ts:36-38`) | source-verified |
| Field exists | `UNKNOWN_FIELD` (`intercropping.ts:157-158`) | source-verified |
| Pond field refused | `FIELD_UNAVAILABLE` when a fish pond owns the field (`:159-161`) | source-verified |
| One active companion | refused `PRECONDITION_FAILED` while a prior companion is un-terminated (`:162-167`) | source-verified |
| Seed cost | `max(1, round(acres * seedCostCentsPerAcre))` from the profile (`:168-171`), cash-checked (`:172-174`), posted to `seed`/cash by `pay` (`:139-153`, `:190-196`) | source-verified |
| Initial forage | `field.forageKgHa += profile.forageKgHa` (`:176-187`) | source-verified |
| Direct mutation | writes `field.intercrop` and the ledger in one returned state; no work order is created (`:176-196`) | source-verified |
| Caller-forged economics | no caller forage/credit/price argument is read; only field id and companion id (`tools/registry/intercropping.ts:32-39`) | source-verified |
| Competition | `intercropFactor` applies the profile competition factor for the first 60 days (`intercropping.ts:496-514`) and is consumed by `src/farmbench/engine/agronomy.ts:1797` | source-verified |

## Trace

`plant_intercrop` -> `plantIntercrop` -> field/pond/active checks -> priced seed `pay` -> `field.intercrop = {companionId, plantedYearIndex, plantedDay, grazing: []}` and `forageKgHa += profile forage`. No scheduler order. The agronomy tick then applies `intercropFactor` to quality during the competition window.

## Verdict

Functional (source-verified).
