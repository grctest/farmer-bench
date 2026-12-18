# Stage 2 — Work enabled and compatibility

**Stage verdict: Fully functional**

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — construct + milk-storage operations | source-verified | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` (8–30) includes `construct`; the `bulk_tank` row carries `capabilities: ['construct']` and `milk_capacity_l: 2000` (`equipment.json:973`). The tank's storage operation is reached through `manage_dairy` (`tools/registry/animal-care.ts#manageDairy`, order 94.5, `domain: 'livestock'`, `phase: 'M/A/E'`) and `manage_livestock action=collect`, both registered once in `TOOL_REGISTRY` (uniqueness asserted at registry.ts:908). |
| Exposed — exported schema admits all actions/aliases | source-verified | `manage_dairy` accepts `action`/`verb` aliases via `stringArgAny` (animal-care.ts:1930); `manage_livestock` action table is layered (`tool-plumbing.md# Livestock action tables`), with `collect` in the shared handler. `registry.ts#canonicalizeProviderSchema` + `input-schema-fallbacks.ts` expose the handler surface; `dispatcher.ts#normalizeToolArgKeys` (1361) mirrors snake aliases. |
| Reachable — bind tank to herd and milking source | source-verified | `manage_dairy action=bind_tank` (animal-care.ts:1965–2008) requires an `equipmentId === 'bulk_tank'` machine and calls `bulkTankServiceable` (`engine/dairy-operations.ts#587`), returning `COOLER_UNAVAILABLE` with `enablingTool: repair_machine` on failure. The milking source is the separate parlor gate in `manage_livestock collect` (registry-livestock.ts:1252–1461: delivered `milking_parlor`, lease-expiry, out-of-service/grounded, capacity and busy-session gates). |
| Reachable — compatibility gate | source-verified | `engine/machinery.ts#checkMachineConfigure` (849) is the live construct-attachment/header compatibility gate (loader `subTask`, `actualLoadT`/`ratedLoadT`, hp and capabilities), consumed by `tools/registry/machinery-configure.ts#configureMachineToolEntry` (348) and `tools/registry-work-order-activation.ts` (1462). It does **not** bind the tank to a herd — that is `bind_tank`, which is the correct authority for a milk asset; no tank-specific compatibility seam is missing. |
| Executed — 2,000 L caps what can be held | source-verified | `engine/dairy-operations.ts#BULK_TANK_CAPACITY_L = 2000` (524) and `#bulkTankOccupancyLitres` (550) derive occupancy from unsold `milk` lots + dairy-herd `productUnits` in litres (`MILK_KG_PER_L 1.03`, `milkUnitsToLitres` 534). `manage_livestock collect` (registry-livestock.ts:1559–1583) refuses `TANK_FULL` with `{usedL, capacityL, requiredL, enablingTool: sell_product, enablingArgs: {productId:'milk'}}` instead of minting phantom milk. `bind_tank` returns the same `capacityL: BULK_TANK_CAPACITY_L` (animal-care.ts:2005). |
| Executed — over-capacity queues/rejects with actionable path | source-verified | `TANK_FULL` is non-destructive (state unchanged) and names `sell_product`; the Night tick also clamps herd `productUnits` to the litre capacity via `milkLitresToUnits(BULK_TANK_CAPACITY_L)` (`engine/livestock-tick.ts:582–590`). |
| Effective — both operations change real state | source-verified | `bind_tank` persists `herd.tankMachineId`; `collect` either books a `milk` inventory lot at ledger-neutral catalog value (registry-livestock.ts:1772+) or dumps drawn units on a failed block (1690–1737). |
| Observable | source-verified | `get_dairy_status` reports the bound machine and cooler; `TANK_FULL` discloses the three volumes. Fill/headroom is absent from the primary observation — see **BT-HEADROOM-OBS**. |
| Settled / durable | source-verified | Occupancy derives from persisted lots and herd buckets, so a sale frees space automatically; invariants run post-invoke (dispatcher.ts:1620) and every tick (tick.ts:117). |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `construct` and milk storage are catalog-registered | committed-artifact / source-verified | `equipment.json:973`; `equipment.ts#EQUIPMENT_OPERATIONS` |
| `bind_tank` serviceability gate is live | source-verified | `animal-care.ts#manageDairy` (1965–1991); `dairy-operations.ts#bulkTankServiceable` |
| `checkMachineConfigure` gates loader construct attachment, not tank binding | source-verified | `machinery.ts#checkMachineConfigure`; `machinery-configure.ts:348` |
| 2,000 L cap is enforced from persisted volume | source-verified | `dairy-operations.ts#bulkTankOccupancyLitres`; `registry-livestock.ts:1559–1583` |
| Capacity number is not catalog-only | source-verified | `livestock-tick.ts:582–590` Night clamp + collect gate |

## Findings and notes

- **BT-HEADROOM-OBS** (Medium, open) applies here: the agent learns occupancy only through the `TANK_FULL` rejection, not from grounding observations. Fix in `engine/observe.ts#buildObservation` + `animal-care.ts#manageDairy get_dairy_status` (see `findings-and-fixes.md`).
- **BT-REPAIR-ACCEPTS-MILK** (Medium, open) is cross-referenced from stage 7: `bind_tank` gates serviceability, but the collect fallback tank selection does not (see stage 7).
- Clarification: a capacity number only in the catalog would be a finding; here it is consumed by two live gates.

Back to [pack index](README.md).
