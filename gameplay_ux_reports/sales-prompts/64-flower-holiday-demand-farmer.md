# Holiday flower demand - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/64-flower-holiday-demand-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - flower prices, holiday demand headroom, capacity and vase-life decay all run in the engine, but the dashboard has no price chart, holiday calendar, capacity strip, held-stock panel or cut planner.

## What the prompt asks for

- A Flower Market card with a mini price sparkline and holiday badges.
- A holiday calendar: year strip with holiday badges, expected demand strength and recommended cutting lead time.
- A price chart with evening closes, a shaded forecast band, a "today" line and holiday markers, plus hover/focus values.
- A capacity strip: bunches sold today versus the daily limit for each buyer.
- A held-stock panel: vase-life days, condition and projected value today versus after the holiday.
- A sales planner with expected bunches by day, capacity remaining and a gap warning.
- Warnings when flowers will miss the window, when capacity is nearly full and when vase life is short.
- Honest failure: a low close versus a high forecast is explained; spoiled stock is written down and itemized.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See flower prices | no | partial | no | `get_market_prices` / `manage_markets` read tools via "More tools"; no market card |
| Holiday calendar / markers | no | no | no | No holiday projection in `TurnContext` (`src/_elysia/app/src/protocol.ts:647`) |
| Price chart and forecast band | no | no | no | No chart component outside run replay; no price history projection |
| Capacity strip | no | no | no | Capacity is enforced by the engine (`markets.json`), never displayed |
| Held stock with vase life | no | no | no | Inventory aggregated in `observation.ts:113`; no expiry/condition |
| Cut planner | no | no | no | Standard work orders only; no season planner |
| Sell into the peak | partial | partial | no | `sell_direct`, `sell_spot`, `settle_florist_demand` as generic forms |
| Spoilage write-down in the journal | partial | partial | partial | Engine posts it; `journal-panel.tsx` shows only envelope text |

## Gaps

- `action-catalog.ts` maps no flower-market action; every pricing and sale tool is hidden in "More tools".
- `TurnContext` carries no price history, forecast band, holiday calendar, capacity remaining or lot vase life, so the chart, strip and held-stock panel cannot be built.
- `TurnContext.inventory` (`observation.ts:113`) loses lot identity, expiry and condition; `hold_flowers` has no visible lot to target.
- The journal shows a raw code for a spoiled lot instead of an itemized write-down.
- No gap warning links the cut date to the holiday window.

## Proposed UX

- **Flower Market card** replacing a bare tool link: current price, tiny sparkline, next holiday badge and "9 days out - start cutting" tip.
- **Season Planner** tab: a year strip with holiday markers, expected demand strength, recommended cut lead time and your planned cuts.
- **Price chart**: evening closes as a line, forecast as a shaded band with a pattern (not colour alone), a vertical today line, holiday flags, and a table toggle; hover/focus shows exact values.
- **Capacity strip**: one row per buyer with a bar and "1,240 / 2,400 bunches".
- **Held stock panel**: each lot with vase days, condition, and projected value if sold today versus after the holiday; buttons Hold in cooler, Discount, Dispose.
- **Sale dialog**: expected price band, capacity left, lot freshness and a net preview; a typed price is disabled with "The engine quote settles this sale".
- **Primary flow**: notice holiday and price -> plan a cut -> cut/bunch -> sell into the peak -> clear leftovers -> read the realized-vs-forecast line.

## Data and server needs

- Add `FlowerMarketView` to `TurnContext`: `cropId`, `currentPriceCentsPerUnit`, `unit`, `history` (day, close), `forecastBand` (low, high), `holidays` (day, name, demandStrength, cutLeadDays), `buyers` (channel, capacityToday, soldToday, remaining).
- Add `FlowerLotView`: `lotId`, `grade`, `bunches`, `vaseDaysLeft`, `condition`, `projectedValueTodayCents`, `projectedValueAfterHolidayCents`.
- Add a write-down `SettlementView` (lot, quantity, lossCents, reason) to the journal/inbox when stock spoils.
- Extend `get_forecast_calibration` output into a UI-readable `ForecastAccuracyView` for the "was the forecast wrong?" explainer.
- Reads can ride on `GET /api/sessions/:id` or a new `GET /api/sessions/:id/flower-market`; writes stay on the turn route.

## Accessibility

- Keyboard path: Market card -> chart -> planner -> sale dialog.
- The chart has a text summary ("price rose from 78 to 104 over 6 days around the holiday") and a table view.
- Forecast bands use pattern plus label, not colour alone; vase-life countdowns are announced in words.
- Reduced motion disables the chart draw animation and confetti at peak sales.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A holiday window is visible, and a cut can be planned for it.
- [ ] The price chart marks holidays and separates forecast from actual closes.
- [ ] Daily capacity is visible and enforced with a clear message when full.
- [ ] Unsold perishable stock shows a warning and is written down rather than kept at full value.
- [ ] A player-entered price has no effect and the UI says so.

## Core dependencies (out of scope)

- The seeded price path, mean reversion, holiday seasonal factors and the flower price profile are engine/catalog calibration.
- Daily capacity values and storage decay rates are engine truth.
- Shelf-life spoilage share and write-down rules are engine rules.
- Market report notice cadence is a market-system setting.
