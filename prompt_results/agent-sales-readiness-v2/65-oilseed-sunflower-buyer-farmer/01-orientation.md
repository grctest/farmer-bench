# Stage 1 — Orientation

Does `buildObservation` and the catalog reads expose the sunflower crop's
base-price unit (`lb`), its oilseed handling class, the 30 lb/bu test weight
and the available buyer channels before a sale?

## Probe

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
```

Fixed seed: `1` (direction confirmed stable on `2`).
Observed ledger delta: **0 c** — the stage is read-only.

## Observed

- `oilseedLbPerBushel('sunflower')` → `30`; `oilseedLbPerBushel('sunflower_flowers')` → `null`.
- `get_market_channels {cropId:'sunflower'}` returns
  `spot_elevator, coop_contract, direct_local, direct_csa, oil_crush, food_hub`
  and exposes `oil_crush` with `saleUnit: "lb"`, `capacity: 500000`,
  `effectivePremiumPct: 2`, `headlinePremiumPct: 4`, `buyerStanding: 50`,
  `gateSatisfied: true`, `enablingTool: "sell_direct"`. `florist_direct` is
  not listed for `sunflower` (its `crop_ids` are `cut_flowers` /
  `sunflower_flowers`).
- `get_observation` with a sunflower lot inside the 4-lot slice exposes
  `unit: "lb"`, `basePriceCentsPerUnit: 25`, `testWeightLbPerBu: 30`,
  `typicalTestWeightLbPerBu: 30`, `spotQuoteCentsPerUnit: 25`, but
  `enablingTool: "sell_spot"`, and `catalogues.channels` carries only
  `{id, name, channelType, cropIds}` for `oil_crush` (no `saleUnit`,
  `price_premium_pct`, `capacity`, or `accepted_grades`).
- `get_observation` with the four opening input lots still holding the 4-row
  sale slice reports only `["L-001"]`; the injected sunflower lot is not
  visible at all (`oilLotVisible: false`). The observation `opportunities`
  list omits `sell_direct_channel` (cap is 8).
- `get_market_prices` returns `sunflower: 25` with profile
  `{basePriceCents:25, preHarvestPeakDay:175, harvestPeakDay:240}` — no unit.
- `get_crop_guide` source (`src/farmbench/tools/registry/observability.ts:1943`)
  does publish `basePrice`, `basePriceUnit`, `testWeight` and `handlingProfile`.

## Verdict

**Works via catalog + `get_market_channels`; `buildObservation` is incomplete
(advisory-only for discovery).** An agent that reads `get_market_channels` and
`get_crop_guide` gets lb, 30 lb/bu, and the `oil_crush` channel before a sale.
An agent relying on `buildObservation` alone sees the unit and 30 lb/bu on an
in-slice lot but not the oil-buyer terms, and is pointed at `sell_spot`.

## Source symbols inspected

- `src/farmbench/catalog/data/crops/sunflower.json` (`base_price.unit: "lb"`,
  `yield_ceiling: 2200 lb/ac`)
- `src/farmbench/catalog/data/grain-handling.json` (sunflower `oilseed`,
  `test_weight_lb_per_bu: 28–32`)
- `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel`
- `src/farmbench/tools/registry/quotes.ts#get_market_channels`
- `src/farmbench/engine/observe.ts#buildObservation` (channels mapping at
  `observe.ts:6485`)
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
  (`enablingTool: 'sell_spot'` at `observe-views.ts:1850`)
- `src/farmbench/engine/markets.ts#marketPriceUnit`
- `src/farmbench/tools/registry/observe.ts#get_market_prices`
- `src/farmbench/tools/registry/observability.ts#get_crop_guide`

## Findings

- **HIGH (F3):** `buildObservation` strips channel terms and points the
  saleable lot at `sell_spot`; the 4-row slice is also budget-pruned/sorted so
  a harvested sunflower lot is hidden behind the opening input lots.
- **MEDIUM (F4):** `get_market_prices` returns bare integers with no unit.
