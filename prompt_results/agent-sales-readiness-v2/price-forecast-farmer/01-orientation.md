# 01 — Orientation before a forecast-led sale

## What the agent can see (runtime-probed, `--seed 1`)

At the opening clock (`yearIndex: 0, day: 1, phase: morning`) `availableToolsForState`
returned 520 tools including:

- `submit_forecast`
- `get_forecast_calibration`
- `get_value_of_information`
- `set_marketing_plan`
- `get_marketing_plan`

`sell_spot` was absent in the morning because it is phase-gated to `E`
(`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`),
not because the tool is missing. At evening it is exposed.

The observation (`src/farmbench/engine/observe.ts#buildObservation`) publishes a
forecast block from `src/farmbench/engine/observe.ts` (lines ~930–940):

```json
{
  "basis": "advisory-forecast",
  "settlementInput": false,
  "subjects": ["corn"],
  "count": 2,
  "resolvedCount": 0,
  "spreadPct": 0,
  "enablingTool": "get_forecast_calibration"
}
```

## What is missing for an agent

1. **No submission discovery in the observation.** `v6.forecast.enablingTool`
   names `get_forecast_calibration` (a read) but never `submit_forecast` (the
   write). There is no forecast entry in `observation.opportunities` (searching
   `observe.ts` / `observe-alerts.ts` finds no `submit_forecast` opportunity).
   An agent that relies on the observation's enabling-tool pointers cannot find
   the submission tool; it must know `submit_forecast` from the tool list alone.
2. **Docs do not name the forecast tools.** A full `lat.md` grep finds no
   `submit_forecast`, `get_forecast_calibration`, `set_marketing_plan` or
   `get_marketing_plan`. `lat.md/marketing-channels.md#Marketing plans` describes
   `createForecastSubmission` in engine-symbol terms only. `lat.md/tool-catalog.md`
   has no forecast entries.
3. **The sales observation can hide submitted forecasts.** The sales slice can
   contain a `marketing` block with forecast rows, p10/p90 and resolution state
   (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, lines
   ~2906–2960). But `SALES_SLICE_CHAR_BUDGET = 900` and `marketing` is second in
   `SALES_SLICE_PRUNE_ORDER`
   (`src/farmbench/engine/observe-views-slices.ts`), while `saleableLots`,
   `assetSales`, `parkedOrders`, `customHire` and `elevator` are floor slices.
   After submitting two price forecasts on seed 1 with a corn lot in inventory,
   the observed `sales` keys were only:

   ```
   saleableLots, gradeDiscountLadder, assetSales, elevator
   ```

   `sales.marketing` was absent, so at the moment of sale the agent cannot read
   its own forecast interval from the observation.

## Assessment

- Tool exposure: **passes** (`submit_forecast` and `get_forecast_calibration` are
  reachable read/write tools).
- Orientation through observation: **partial**; the forecast write tool is not
  advertised and the forecast slice is pruned in the normal saleable-lot case.

See [findings-and-fixes.md](findings-and-fixes.md) F-04 and F-03.
