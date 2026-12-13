# Stage 3 - Minerals

Trace `manage_livestock action=minerals`, deficiency-recording aliases, inventory lots, quantity units, Night balancing, and real correction of flags.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_livestock` action family includes `minerals`, `mineral`, `mineral_supplement`, `supplement_minerals` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1579-1582`); `deficiencyFlags` recording action shares the followup table. |
| Arguments | `inventoryLotId` (with `lot_id` -> `inventoryLotId` normalization), `quantityKg`; caller `clearDeficiencies`/`deficiencyFlags` are echoed as ignored (`registry-livestock-followups.ts:734-740`, `:795-800`, `:885-895`). |
| Inventory lots | Accepted products `mineral-mix` and `sheep-mineral`, unit `kg`; anything else returns `INSUFFICIENT_INVENTORY` with the accepted list (`:676-700`). |
| Quantity/units | `quantityKg` must be finite, positive and within the lot; the lot quantity and value are written down proportionally (`:701-720`). |
| Night balancing | `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick` consumes a quarter-day need, raises `minerals low`, and at Night clears at most one flag by dosing `mineralBalancingDose` (`livestock-nutrition.ts:134-175`); live caller `src/farmbench/engine/livestock-tick.ts:329`. |
| Real correction | `supplementMinerals` adds inventory and stamps the day (`:210-240`); the followup then clears the balancing flag from state, not from the caller list (`registry-livestock-followups.ts:720-730`). |
| Observable | Response returns cleared flags, remaining flags, `mineralStatus` and a balance report; `get_herd_status` publishes `minerals` and `mineralBalance`. |

## Trace

- `manage_livestock { action: 'minerals', herdId, inventoryLotId, quantityKg }` -> lot write-down -> herd minerals inventory up -> balancing flag cleared -> Night tick keeps clearing one per night.
- Deficiency recording -> `deficienciesFollowup` derives flags from state (`deriveMineralDeficiencies`) and ignores asserted lists (`registry-livestock-followups.ts:865-905`).
