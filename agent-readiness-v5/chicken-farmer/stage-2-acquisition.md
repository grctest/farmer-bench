# Stage 2 — Acquisition

## Intent

`lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Housing-and-grazing`, `lat.md/machinery-labor.md#Inputs-and-upkeep`, and `lat.md/tool-catalog.md#Field-and-animals` describe buying layers/broilers, ordering feed and bedding, and enforcing real housing capacity.

## Surface trace

- `buy_livestock` is registered at `src/farmbench/tools/livestock/livestock.ts:25-33` and implemented by `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`:1034-1285`).
- Species aliases include `layer/layers/hen` and `broiler/chicken/meat_chicken` (`registry-livestock-sales.ts:995-1030`).
- Housing capacity is checked by `checkHousingCapacity` in `src/farmbench/engine/housing.ts:407-424`; purchase calls it at `registry-livestock-sales.ts:1080-1111`.
- `order_input` is registered at `src/farmbench/tools/registry/inputs.ts:29-362`; `placeInputOrder` prices, prepays, and schedules delivery in `src/farmbench/engine/input-market.ts:487-880`.
- `create_housing` / `move_herd` are registered at `src/farmbench/tools/registry/housing.ts:671-691`.

## What works — runtime-probed and source-verified

- Buying 10 broilers returned `OK`, created a real herd, posted the catalog purchase cost, and appended purchase movements.
- Adult purchase dates remained invariant-safe; existing W1/W4 tests pass.
- Feed and bedding orders returned real order ids, prepaid cash, and next-morning inventory lots.
- Purchase and placement call `checkHousingCapacity` when a housing id is present.
- The no-coop placement path now returns `enablingTool: 'create_housing'`; the v4 CF-11 residual is closed for placement.
- `buy_livestock` is available before ownership, so a farm without a herd can bootstrap.

## Broken or misleading

### CF-35 — bought birds cannot be sold until an under-discovered certificate step

`buyLivestock` appends a purchase movement but no certificate (`registry-livestock-sales.ts:1166-1189`). After the six-day standstill, `livestockSaleGate` requires a movement certificate (`src/farmbench/engine/livestock-sale-gate.ts:178-186`).

**Runtime-probed.** A purchased broiler flock was blocked with `CERTIFICATE_REQUIRED`; `log_herd_movement` returned `UNKNOWN_TOOL`; `manage_livestock({action:'movement'})` succeeded and cleared the gate.

The text cheat-sheet advertises the nonexistent `log_herd_movement` name (`src/farmbench/providers/prompt.ts:131-137,206`), even though the real handler is `manageLivestockFollowups.movementFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:107-299`). This is a W3 regression: the schema test checks the advertised string, not registry existence.

### CF-41 — direct chick/pullet purchase is not wired

The catalog publishes `hatchery-chick` at 350¢ (`src/farmbench/catalog/data/products/livestock.json:37-50`), but no source consumer references that id. `buy_livestock` buys `layer` or `broiler` head at the species price; chicks are obtained only through `set_eggs` or by buying generic broiler/layer head. The prompt's “buy chicks or pullets” path is therefore only partially represented.

### CF-39 — housing capacity is real, housing capital and operating economics are not

`create_housing` appends a facility without a ledger entry (`tools/registry/housing.ts:121-203`). The guide's `housingCostCentsPerHeadDay`, `feedMultiplier`, and `eggPremiumMultiplier` fields (`engine/housing.ts:168-265`) have no live consumers. A correct agent can create free capacity and cannot rely on the published housing-cost/premium table.

## Exact fixes

1. In `buyLivestock`, issue or return a movement-certificate prerequisite with `enablingTool: 'manage_livestock'`; do not make the agent discover it through a failed sale.
2. Either register `log_herd_movement` as an alias to `movementFollowup`, or replace the cheat-sheet/test references with `manage_livestock action:'movement'`.
3. Add a chick/pullet acquisition action that consumes `hatchery-chick`, initializes age/weight, and creates the correct poultry batch, or remove the dead catalog row and narrow the prompt.
4. Price housing creation and apply the housing matrix in live economics; see CF-39.

## Verdict

**Exposed: yes. Reachable: yes, with a paperwork trap. Functional: mostly.** Bird and input purchases work, but a bought flock is not sale-ready without an obscure extra call, and direct chick economics are incomplete.
