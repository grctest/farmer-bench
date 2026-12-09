# The price-forecast marketer farmer

## Verdict
**Playable with manual fallback.** Forecasts, information purchases, marketing plans and sales can all be issued from the Manual tool browser, but Guided Farm offers only "Sell product", and nothing in the UI turns forecast accuracy into a decision.

## Player loop
- Read market prices, cash bids, weight-class advice and the report calendar; buy information that is worth its cost.
- Submit price forecasts, then score them (MAE/RMSE/bias) after the nightly close.
- Record a marketing plan (crop, acres, share) and revise it as the season develops.
- Enable the market rhythm, then time spot and forward sales around report days, cash bids and delivery windows.
- Settle elevator deliveries, collect receivables, and reconcile information spend against realized prices and NAV.

## Required actions
- Read: `get_market_prices`, `manage_markets action=calendar|bid|weight`, `get_observation`.
- Information: `get_advice topic=price`, `buy_sensor`, `subscribe`, `get_subscriptions`, `get_value_of_information`.
- Forecast: `submit_forecast variable=price`, `get_forecast_calibration`.
- Plan: `record_marketing_plan` / `set_marketing_plan`, `get_marketing_plan`.
- Timing and execution: `manage_markets action=enable`, `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Market prices, calendar, bids, weight | No | Yes - market tools, output in Inbox | Generic run only | No price board or report calendar |
| Buy information (sensor, subscription, advice) | No | Partial - sensor and subscription ids are hidden | Generic run only | No information shop |
| Submit a price forecast | No | Yes - crop picker supplies the subject, value and target day are numeric | Generic run only | No forecast form or history |
| Forecast calibration | No | Yes - read tool, Inbox | Generic run only | No scorecard or accuracy trend |
| Marketing plan | No | Partial - crop picker works; targets are a loose object | Generic run only | No plan tracker |
| Time sales around report days | No | Yes - enable market rhythm; sell spot | Generic run only | No report-day cue before selling |
| Forward contract, delivery, haul, settle | No | Partial - contract signing works; delivery and settlement need hidden lot/contract ids | Generic run only | Execution half is fragile |
| Sell output | Yes - `sell_product` | Yes - `sell_spot` too | Generic run only | Guided has no spot or forward sale |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- Guided Farm has no market, information, forecast or marketing-plan action; the only related chores are sell product, order supplies and inventory (src/_astro/src/game/action-catalog.ts:41-337).
- No market price board or report calendar; prices exist only as Inbox text from `get_market_prices`, and there is no chart or report-day marker.
- No forecast entry or scorecard: `submit_forecast` and `get_forecast_calibration` are Manual-only, and calibration never feeds any UI decision.
- Sensor and subscription ids are entity keys with no turn-context options, so they are hidden by the form (src/_astro/src/components/forms/schema-form.tsx:377-378) - buying information may be impossible without an id enum in the schema.
- Delivery/settlement tools need contract and lot ids that the form cannot supply; only crop/product pickers exist (src/_astro/src/islands/PlayScreen.tsx:239-274).
- The Shop dialog is unreachable (src/_astro/src/islands/GameScreen.tsx:112, 760-769) and session creation exposes no seed or opening scenario.

## Recommended UX
- Add a **Markets** card: current prices, cash bids, weight-class advice, report calendar and a one-click "Enable market rhythm", with price history per crop.
- Add a **Forecast** card: submit form (crop prefilled from the picker, target day, value, horizon), plus MAE/RMSE/bias history and a "what changed since the report" line.
- Add a **Marketing plan** card with crop/acre/share, revisions and a progress bar against the plan.
- Add an **Information shop** listing advice topics, sensors and subscriptions with cost and expected noise reduction.
- Add a sale wizard that compares spot vs forward, shows delivery windows and pre-fills contract/lot ids from inventory.
- Wire the Shop trigger; add seed/opening-scenario to New Farm and Play.

## Priority
P2 - every tool exists and the forecast loop is usable in Manual; the missing piece is turning market and calibration data into a visible decision surface.

## Acceptance script
1. Start a Manual session; call `get_market_prices` and `manage_markets action=calendar`; confirm the crop prices and report days appear.
2. Enable the market rhythm and buy one information source; confirm cost and noise reduction.
3. Submit a price forecast using the crop picker; advance to the target day and read `get_forecast_calibration`.
4. Record a marketing plan and read it back.
5. Sell spot on a report day, sign a forward contract, schedule delivery, haul a load and settle the elevator; confirm cash and receivables post once.
6. Open Guided Farm and confirm only "Sell product" is available from this persona's toolset.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`submit_forecast`, `get_forecast_calibration`, `record_marketing_plan`, `manage_markets`, `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: PFM-08 (High) - no fixed-seed lane compares accurate vs inaccurate forecasts sold on a report day; information price movement is a separate seam (`ADVICE_SALE_PRICE_CAP_BPS`).
