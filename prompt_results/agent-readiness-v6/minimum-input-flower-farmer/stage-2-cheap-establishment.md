# Stage 2 — Cheap establishment

**Prompt scope:** `order_input` for the lowest-cost seed, `plant_field` with direct seeding,
`seedRateSeedsPerAcre` and `requireSeedInventoryForPlantOrder`; verify deposit, short fill, seed units,
and that skipping plugs is a real path rather than an unmodelled convenience.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; not re-probed) |
| Ruleset id | `realism_v1` |
| Opening scenario | canonical `createOpeningState`: F-001 40 ac (two ~20 ac zones), cash 10,000,000c |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks / 1 crop year |

## End-to-end trace (complete)

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registration | `order_input` — domain `inputs`, action `order_input`, phase `M/A/E`, `inputSchema: inputActionSchema('order_input')`; `plant_field` — domain `field_work`, action `plant`, phase `*`, `schemaWithExtraArgs('plant_field', 'field_work', ZONE_SCOPE_PROPERTIES)` (admits `seedUnits`/`seed_units`, `crop`/`cropId`, `varietyId`, `zoneId`/`zones`, `seedRate`, `acres`) | `src/farmbench/tools/registry/inputs.ts` (L158); `src/farmbench/tools/registry/field-work.ts` (L255) | source-verified |
| Availability predicate | `order_input` needs no domain; `plant_field` needs no `prerequisite` domain and has no `available(state)`. Both are admitted whenever the registry admits them | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Schema parity | `normalizeToolArgKeys` + `validateToolArgs` run before the handler; `TOOL_ARG_KEYS_BY_NAME` covers `plant_field`/`order_input` aliases, and `createPlantingWorkOrder` reads `crop`, `seedUnits`, `varietyId`, `zoneId` | `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Handler — seed order | `placeInputOrder`: prices the product from the catalog/quote, applies the **10% non-refundable seed deposit** (`seedOrderDepositCents`), computes the fillable quantity inline from `inputAvailability` + `supplierConstrainedQuantity`, and returns `PARTIAL_FILL` when the supplier fills short | `src/farmbench/engine/input-market.ts#placeInputOrder` (L595), `#seedOrderDepositCents` (L313), `#inputAvailability` (L176), `#supplierConstrainedQuantity` (L186) | source-verified |
| Dead helper | `supplierOrderFill` (L144) is imported by tests only (`tests/unit/engine/input-macro-stockout.test.ts`); `placeInputOrder` re-implements the fill math — **MF-10** | `src/farmbench/engine/input-market.ts#supplierOrderFill` | source-verified |
| Engine mutation | `order_input` writes a prepaid/seed order + deposit into `state`, and inventory arrives on the next-morning delivery tick (returned `dueDay`, `dueYearIndex`, `etaTick`) | `input-market.ts#placeInputOrder` | source-verified |
| Handler — planting | `createPlantingWorkOrder` resolves `seedRateSeedsPerAcre`, checks `requireSeedInventoryForPlantOrder` (refuses `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'`; requires whole-number `seedUnits`), builds the order, and `maybeActivateCropWorkOrder` binds or queues resources | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (L668); `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` (L1420); `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` (L203) | source-verified |
| Crop identity | `CROP_IDS` includes `cut_flowers` and `sunflower_flowers`; catalog JSON carries one seed rate (45,000 seeds/ac / 18,000 seeds/ac), `typical_final_stand_fraction` 0.82 / 0.86, and a 12,000 / 5,400 bunch/ac ceiling | `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/data/crops/cut_flowers.json` | source-verified |
| Completion | `applyCropWorkOrderCompletion` → planting branch creates the stand, annual yield potential, and the persisted `FlowerCuttingState` via `createFlowerCuttingState` (rejects a non-positive cut count or empty windows) | `src/farmbench/engine/crop-completion.ts` (L1060-1160; `createFlowerCuttingState`); `src/farmbench/engine/flower-contract.ts#createFlowerCuttingState` | source-verified |
| Skipping plugs | `plant_field` consumes **seed** inventory only (`seedInventoryForPlantOrder`), never plug cells. Plugs (`plug-cut_flowers`, 45c/cell) are a separate seed SKU and the transplant path (`TRANSPLANT_CROPS` now includes both flower ids) is optional, not required | `src/farmbench/catalog/data/products/seed.json`; `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |
| Scheduler / Night caller | `runScheduler` activates/advances the plant order and `applyCropWorkOrderCompletion` fires on completion; planting ticks run in the agronomy/phenology systems | `src/farmbench/engine/scheduler/index.ts#runScheduler` (L662) | source-verified |
| Persisted state & invariants | Stand + `flowerCutting` persisted; `assertAdvancedSystems` requires `flowerCutting` on any flower stand (`isFlowerCropId` → missing `flowerCutting` throws) | `src/farmbench/engine/state/invariants-advanced-systems.ts` (L354) | source-verified |
| Observation / alert | `get_observation` field slice exposes stage, cuts-this-year, quality history; `get_field_status` shows per-zone soil/stand; seed gate refusal returns `INSUFFICIENT_INVENTORY` with `order_input` | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/observability.ts#get_field_status` | source-verified |
| Ledger / NAV | Deposit and seed cost debit `cash`/`inventory` through `postLedgerEntry` at order time; seed inventory enters NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry` (L150) | source-verified |

## Affordability note (source-derived arithmetic)

- 40 ac × 45,000 seeds/ac × 8c = **14,400,000c** (144,000 USD) — more than the 10,000,000c opening
  cash. The whole opening field cannot be seeded at open; the minimum-input farmer must scope a
  single ~20 ac zone (7,200,000c) or a partial-zone booking. `source-verified` arithmetic.
- Cheapest variety (`cut_flowers_mixed_early`, −3%) lowers the seed bill to 349,200c/ac without
  runtime confirmation that the cheaper variety's −6-day maturity and 94% yield are worth it.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `order_input` refusable only with named enabling tool | yes (`INSUFFICIENT_FUNDS`, `UNKNOWN_PRODUCT`) | source-verified |
| Seed deposit applied and non-refundable | yes — `seedOrderDepositCents` 10%, on seed category only | source-verified |
| Short fill reported | yes — `PARTIAL_FILL` / `STOCK_OUT` from the inline fill | source-verified |
| Seed units integer-checked | yes — `requireSeedInventoryForPlantOrder` | source-verified |
| Direct seeding without plugs | yes — seed inventory is the only establishment input | source-verified |
| Plugs optional (not silent substitute) | yes — `plug-*` SKU is separate; transplant path is optional | source-verified |
| Full 40 ac affordable at open | **no** (144,000 USD > 100,000 USD cash) | source-verified arithmetic |
| Runtime reachability (seed 1) | **not re-probed** | — |

## Status

- Evidence class: `source-verified` only.
- Runtime probe: not performed.
- Outcome: **functional with an affordability constraint** — the cheap direct-seed path exists
  end-to-end; the whole opening field is unaffordable at open, which pushes the persona onto one zone.
