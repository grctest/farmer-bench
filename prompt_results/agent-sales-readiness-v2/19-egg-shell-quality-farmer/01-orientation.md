# Stage 1 — Orientation: what the agent can see before marketing eggs

## What the docs promise

- [[lat.md/livestock.md#Livestock and apiary#Herds]] says herd detail carries
  "health, feed reserve, product units, bedding dryness, heat danger, the
  welfare band (`welfare.band`), breeding state (`breeding.status`), calving
  due, withdrawal, capacity and the poultry batch list" (livestock.md:29).
- [[lat.md/tools.md#Agent tools]] repeats that the animals desk reads health,
  feed, products, bedding, heat, welfare band, breeding state, calving due,
  withdrawal, capacity and poultry batches "without importing engine types"
  (tools.md:35).
- [[lat.md/community-welfare.md#Community and welfare#Housing and pasture]]
  says the housing matrix publishes the free-range 1.12× egg premium and the
  welfare points (community-welfare.md:61-63).
- [[lat.md/enterprise-economics.md#Enterprise economics]] names
  `market-sale-paths.ts#settledLotPriceCents` as the single lot-settlement
  authority (enterprise-economics.md:7, 39-41).

## What actually exists

**In the observation model (source-verified):**

- `src/farmbench/engine/observe.ts#PoultryBatchView` (observe.ts:1380-1398)
  carries `shellQualityPct` (line 1397) and the other batch fields.
- `HerdObservation` carries `poultryBatches`, `eggLay` (`uncollectedEggs`,
  `layingHead`, `layMultiplier`, `enablingTool`) and `flock` (`registered`,
  `photoperiodHours`, `daysToMolt`, `moltRecoveryRemaining`) at
  observe.ts:1565-1590; `HerdDetailView` (observe.ts:1634-1660) includes
  `poultryBatches`, `eggLay` and `flock`.
- The values are assembled by
  `src/farmbench/engine/observe-alerts.ts` (observe-alerts.ts:4240-4262) using
  `layerProductionFactor`, and `buildObservation`
  (`src/farmbench/engine/observe.ts#buildObservation`, observe.ts:4013)
  publishes them; `poultryNextActions` is merged into the observation tail at
  observe.ts:4481.
- `manage_poultry action=status` independently returns per-batch
  `shellQualityPct` and `layMultiplier`
  (`src/farmbench/tools/registry/poultry.ts`, poultry.ts:244-271).

**In the primary herd tool (runtime-probed, `--seed 1`):**

`get_herd_status` returned a herd record with `housing` (mode, housingId,
kind, welfareHousingPoints, gradeLabel, bunkCode) but **no** `poultryBatches`,
`eggLay`, `flock` or shell-quality field. The tool's own payload is built in
`src/farmbench/tools/registry/foundation.ts` (schema at foundation.ts:134-170,
handler at foundation.ts:360-519; housing readout at foundation.ts:492-507).
So the advertised herd-detail projection is not what the herd-status tool
returns.

**Egg sale terms (source-verified):**

- `get_market_prices` returns `state.market` verbatim
  (`src/farmbench/tools/registry/observe.ts`, observe.ts:890-900), and
  `state.market` is the crop-commodity price state built from
  `DEFAULT_PRICE_PROFILES` (`src/farmbench/engine/markets.ts#createMarketState`,
  markets.ts:484-524). Eggs are a livestock product with a catalog base price
  (`src/farmbench/catalog/data/products/livestock.json`, 320 cents/dozen) and
  are not in that market table.
- No egg quote tool exists: a grep of the tool registries for `eggs` finds no
  quote handler, and `sell_product` only reports `priceCentsPerUnit` (the
  pre-stage settled unit) and the two egg multipliers *after* settlement
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts`,
  registry-livestock-sales.ts:1520-1561).
- The agent can infer the base from an egg lot's inventory book value
  (collection books `valueCents = dozens × 320`,
  `src/farmbench/tools/livestock/registry-livestock.ts`, registry-livestock.ts:1772-1783)
  and the housing premium from `get_herd_guide`
  (`src/farmbench/tools/registry/housing.ts`, housing.ts:1080-1087, rows from
  `getHousingGuide` housing.ts:288-296), but not the shell multiplier or buyer
  terms.

## Assessment for an AI agent

- **Exposed:** shell quality (`poultryBatches[].shellQualityPct`), lay
  multiplier, flock program state, housing kind/welfare points, the guide
  matrix, and poultry next actions.
- **Not exposed:** shell-quality price factor, egg base/effective price,
  housing premium actually payable, buyer standing for the egg outlet. An agent
  cannot "check shell quality before marketing" in price terms; it can only
  check a percentage and a lot grade.
- **Reachable but easy to miss:** the shell-quality read lives in
  `get_observation` / `manage_poultry status`, not in `get_herd_status`; an
  agent that follows the herd-status tool never sees it.

## Findings for this stage

- **F12 (Low):** `get_herd_status` omits the poultry batch, egg-lay and flock
  fields that `HerdObservation` carries.
- **F8 (Low):** no pre-sale egg price/terms readout; the sale response reports
  a per-unit price that excludes the shell/housing/welfare stages.
- **F9 (Low):** the egg-inventory next action names
  `manage_livestock action=sell` (a live-head cull outlet) instead of
  `sell_product product=eggs` (`src/farmbench/engine/poultry.ts`,
  poultry.ts:1116-1133; `sellLivestock` registry-livestock.ts:2720-2799).

## Fixes

- Project `poultryBatches`, `eggLay` and `flock` into the `get_herd_status`
  payload from the same `HerdObservation` fields already used by
  `observe-alerts.ts:4240-4262` (no new engine truth).
- Add a read-only egg quote (base × grade × shell × housing × welfare) to the
  observation or a `quote_product_sale` tool, and report the effective
  per-unit price in `sell_product`'s response.
