# Stage 2 - Balancing

Does `manage_livestock action=minerals` (aliases `mineral`, `mineral_supplement`, `supplement_minerals`) honour `inventoryLotId`, positive `quantityKg`, accepted products, inventory debit, `clearDeficiencies` behaviour, health change and Night reserve consumption?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action and schema | Handler | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock action=minerals|mineral|mineral_supplement|supplement_minerals` | `registry-livestock-followups.ts#mineralsFollowup` | - | - | - | `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` | source-verified |
| Lot | `inventoryLotId`/`lotId` | looks up `state.inventory` | - | - | - | same | source-verified |
| Product | only `mineral-mix` or `sheep-mineral`, `unit: 'kg'` | else `INSUFFICIENT_INVENTORY` with `accepted` list | - | - | - | same | source-verified |
| Quantity | finite, > 0, <= lot quantity | else `VALIDATION_ERROR` with `availableKg` | - | - | - | same | source-verified |
| Inventory debit | - | consumes `quantityKg` and prorated `valueCents` from the lot | `state.inventory` | no cash posting (already paid at purchase) | same | source-verified |
| Supplement | - | `supplementMinerals(herd, quantityKg, clock)`: inventoryKg += dose, lastSupplemented date, `healthPct + 0.5` (max 100) | `herd.minerals`, `herd.healthPct` | - | `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals` | source-verified |
| Clear deficiencies | caller `clearDeficiencies` | **ignored and echoed**; cleared flags come from `mineralBalancingDose` (one oldest flag) | `herd.minerals.deficiencyFlags` | - | `#mineralBalancingDose` | source-verified |
| Night consumption | `livestock-tick.ts` line 329 | `applyMineralTick({minerals, head, night})`: eats daily need per tick (`/4`), sets `minerals low`, clears the oldest flag at night when covered | `herd.minerals` | - | `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick` | source-verified |
| Repeatability | - | the lot is consumed proportionally; a second dose needs a second lot | - | - | same | source-verified |

## Assessment

The dose path is state-driven: products whitelisted, quantity bounded by the lot, inventory debited proportionally, health nudged, deficiency clearing state-derived (one flag per dose), and the Night tick consumes reserves and clears flags. Caller clear lists are echoed, never settled. No finding at this stage.
