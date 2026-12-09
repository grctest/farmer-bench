# The paid-information-portfolio farmer

## Verdict
**Playable with manual fallback.** Sensor, subscription, forecast and strip-trial tools exist in the dispatcher, but Guided Farm has no information action and Manual has no portfolio view of coverage, lag, freshness or trial results.

## Player loop
Buy sensors and subscriptions, bind them to fields or sources, submit forecasts and check their calibration, run strip trials and read the confidence interval, consume the improved advice in a real input or marketing decision, and reconcile the information spend and the decision's payoff in NAV.

## Required actions
- Portfolio: `buy_sensor`, `subscribe`, `get_sensors`, `get_subscriptions`, `get_info_network`, `get_value_of_information`.
- Forecast: `submit_forecast`, `get_weather_forecast`, `get_forecast_calibration`.
- Trials: `run_strip_trial`, `get_strip_trials`, `get_trial_results`, `get_variety_ranking`.
- Consume: `get_advice`, `get_market_prices`, `get_field_status`, `scout_field`.
- Decide and settle: `order_input`, `sell_spot`, `get_nav_breakdown`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Buy/bind sensors | No | Yes - field picker works, sensor ids are not listed | Generic run only | No sensor inventory |
| Subscribe/manage feeds | No | Yes | Generic run only | No feed coverage or expiry view |
| Submit/score forecasts | No | Yes - submit and calibration read | Generic run only | No forecast skill chart |
| Run strip trials | No | Yes - trial ids typed | Generic run only | No trial designer or results comparison |
| Read advice/fidelity | No | Partial - advice text in Inbox | No | No advice-to-decision link |
| Act on the decision | Partial - order input, sell product | Yes | Generic run only | No price/advice context in Guided dialogs |
| Value of information | No | Yes - read-only tool | No | No readout tied to a decision |

## Critical gaps
- No information portfolio surface: sensors, subscriptions, coverage, lag, freshness, expiry and monthly cost are scattered across read-tool Inbox entries.
- No sensor or feed entity pickers, so binding and cancelling require typed ids.
- No trial workflow: the player cannot design a trial, see its confidence interval next to a field, or apply the result to an input decision.
- Advice is plain text in the Inbox; there is no button that carries it into `order_input` or a sale decision.
- The value-of-information tool is read-only with no decision context, so it cannot show what was actually gained.
- No seed/opening-scenario choice, no stance/observability control, and the AI cockpit cannot be prompted with this strategy.

## Recommended UX
- Add an **Information** card: sensors and subscriptions with coverage, lag, freshness, expiry and cost, plus Buy/Subscribe/Cancel buttons.
- Add a **Forecast** panel: submit a forecast, show realized-vs-forecast skill and calibration over time.
- Add a **Strip trial** wizard: choose field, treatment and check strip, see the CI, and offer "use this in the next input order".
- Turn advice entries into action chips that prefill `order_input` or the sale dialog with the advice id.
- Extend entity options with sensor, subscription and trial ids; add seed/scenario/stance fields to session creation; add a strategy prompt and scenario selector to the AI cockpit.

## Priority
P2 - a specialist information enterprise; the tools exist, so a portfolio card and a trial wizard are the main work.

## Acceptance script
1. Start a Manual session and buy a sensor for a field; confirm it appears in `get_sensors` with coverage.
2. Subscribe to a feed and confirm lag/expiry in `get_subscriptions`.
3. Submit a forecast, advance past the target day, and confirm `get_forecast_calibration` scores it.
4. Run a strip trial, read the CI in `get_trial_results`, and apply the result to an input order.
5. Sell the resulting crop and confirm information cost and sale both post once in NAV.
6. Open Guided Farm and document that no information action exists.

## Core dependencies (out of scope)
- F110-01 (High, still open): purchased fidelity tightens observations only; no handler turns it into a state-priced sale-timing or input decision, so the information edge has no settled payoff.
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits seed, stance and observability.
- Fidelity multipliers and trial settlement live in `src/farmbench/engine/info-sensors.ts`, `info-subscriptions.ts`, `info-network.ts` and `strip-trials.ts`; this report does not re-audit them.
