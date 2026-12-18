# Price-forecast farmer — agent sales readiness audit (v2)

Lens: documented price forecasts with intervals and forecast-driven selling versus
weather-only forecast variables. Persona: an AI agent running one fixed-seed
(`--seed 1`) 365-day season through the public tool surface, with no live model
provider. Source prompt: `prompts/sales-prompts/07-price-forecast-farmer.md`.

## Verdict

**NOT READY for forecast-driven selling.** The forecast half of the loop is live and
honestly labelled: `price` is a first-class `ForecastVariable`, a submission validates a
crop subject and interval, persists through `submit_forecast`, and calibrates against the
recorded evening market close. The selling half does not exist: no sale, contract,
limit-order, NAV, cash, receivable or buyer-standing path consumes a submitted forecast.
The forecast is a scored journal entry. The only priced information input to a sale is a
delivered analyst signal (`signalRef`), a different mechanism capped at 100 bps. The
bounded sales observation is also empty on the opening farm (6.7–6.9 KB payload against a
900-character budget), so the agent does not even see its lots or forecast rows there.

Supporting evidence: two lightweight fixed-seed pure probes (no test suite, no 365-day
run) recorded in [08-settlement-and-evidence.md](08-settlement-and-evidence.md); every
other claim is source-verified with a file/symbol chain.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Forecast tools exist in every phase, but the bounded sales projection is empty (6.7–6.9 KB payload vs a 900-char budget) and the observation points only at calibration. |
| 2 | Forecast variables | [02-forecast-variables.md](02-forecast-variables.md) | `info-state.ts#ForecastVariable` includes `price`; a second weather-only `ForecastVariable` in `weather.ts` collides by name. |
| 3 | Submission | [03-submission.md](03-submission.md) | `createForecastSubmission` validates and persists via `submit_forecast`; a length-based id duplicates at the 400 cap and a >10-year target passes the tool but fails the invariant. |
| 4 | Calibration | [04-calibration.md](04-calibration.md) | `forecastCalibrationReport` scores price against recorded closes, but accepts same-day hindsight and its weather truth omits the live climate regime. |
| 5 | Price path link | [05-price-path-link.md](05-price-path-link.md) | `stepMarketPrices` is the real evening close and `recordMarketClose` persists it; a spot sale on day D prices day D−1's close. |
| 6 | Forecast-driven sale | [06-forecast-driven-sale.md](06-forecast-driven-sale.md) | No bridge from forecast to sale; a manual limit order is the only path, and the forecast record is not part of it. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Spot, elevator and limit paths reject or ignore caller prices; the realized forecast value comes only from the engine resolver. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | The forecast score lands in no cash/NAV/standing bucket, and both committed persona counterfactuals are caller-valued proxies that never submit a forecast. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked register with
exact file/symbol-level fixes.

## Evidence labels

- **source-verified** — read in this checkout (`file#symbol` chain given).
- **probe** — executed here as a lightweight pure-function probe at seed `1` (or
  seed-independent); the exact command and output are quoted in the document.
- **committed-artifact** — committed doc or reference artifact.
- **historical** — `lat.md` prose describing an older state; never used alone.

No `bun test`, golden test, or full 365-day run was executed: the operator forbids it for
compute reasons. Settlement conclusions therefore rest on reachability (a complete
absence of consumers across `src/farmbench`) plus the pure probes, which the prompt
explicitly accepts as evidence.
