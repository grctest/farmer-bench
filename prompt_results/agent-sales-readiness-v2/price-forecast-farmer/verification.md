# Verification — fixed-seed dispatcher probes

All runtime probes used seed `'1'` with the public dispatcher
(`createRun` → `createSession` → `invokeTool` from
`src/farmbench/runner/dispatcher.ts`). No live model provider was invoked.
Probe scripts lived under `/tmp` and were not added to the repo.

## Evidence summary

| Check | Class | Result |
|---|---|---|
| Forecast tools in `availableToolsForState` | runtime-probed | `submit_forecast`, `get_forecast_calibration`, `get_value_of_information`, `set_marketing_plan`, `get_marketing_plan` present; `sell_spot` phase-E gated |
| Price forecast submission | runtime-probed | `OK`, persisted `FC-0-1-1` with p10/p90 |
| Invalid price subject | runtime-probed | `VALIDATION_ERROR` with allowed crop list |
| Inverted interval | runtime-probed | `VALIDATION_ERROR` |
| Caller `actual` on submission | runtime-probed | `VALIDATION_ERROR` (additional property) |
| Evening close recording | runtime-probed | day 3 corn 461; day 10 corn 472 |
| Price calibration against close | runtime-probed | day 3 verified 1, MAE 59, actual 461; day 10 verified 1, MAE 48, actual 472 |
| Interval coverage | runtime-probed | day-10 forecast 520 [480,560] vs 472 → coverage 0 |
| `get_value_of_information` actual | runtime-probed | `actual: 472`, `verified: 1` |
| Caller sale price rejection | runtime-probed | `INVALID_SALE` / `CALLER_PRICING_IGNORED` |
| Forecast id as advice signalRef | runtime-probed | `NOT_FOUND` / `UNKNOWN_ID` |
| Paired forecast/no-forecast sale | runtime-probed | identical payload; cash delta 45,087¢ both |
| `state.forecasts` resolution | runtime-probed | `v6.forecast.resolvedCount` stays 0 after target day |
| Sales `marketing` slice visibility | runtime-probed | pruned; `sales` keys lacked `marketing` |
| `includeErrors` arg | runtime-probed | `VALIDATION_ERROR` (additional property) |
| Call graph for forecast consumers | source-verified | only read/observation/calibration/invariant/transcript callers |
| Tool docs presence | source-verified | no `submit_forecast` in `lat.md` |
| `FORECAST_SUBMISSION_LIMIT` doc value | source-verified | doc says 500; constant 400 |

## Representative raw outputs

### Submission and calibration (`--seed 1`, target day 10)

```
SUBMIT OK
{"id":"FC-0-1-1","submittedAt":{"yearIndex":0,"day":1},
 "targetYearIndex":0,"targetDay":10,"variable":"price",
 "value":520,"p10":480,"p90":560,"subjectId":"corn"}

CLOSE_DAY10_CORN 472
CAL_AFTER OK
{"verified":1,"pending":0,
 "byVariable":{"price":{"verified":1,"meanAbsoluteError":48,
   "rootMeanSquaredError":48,"bias":48,"brierScore":null}},
 "intervalCoverage":{"submissions":1,"verifiedIntervals":1,
   "insideCount":0,"coverage":0}}
VOI OK {"actual":472,"verified":1}
```

### Paired sale (`--seed 1`, day 4 evening)

```
CLOSE_DAY3 { A: 461, B: 461 }
CAL_A OK {"verified":1,"byVariable":{"price":{"verified":1,
  "meanAbsoluteError":59,"rootMeanSquaredError":59,"bias":59,
  "brierScore":null}}}
CASH_DELTA_EQUAL { A: 45087, B: 45087 }
SELL_DATA_IDENTICAL true
OBS_V6_FORECAST {"basis":"advisory-forecast","settlementInput":false,
  "subjects":["corn"],"count":1,"resolvedCount":0,"spreadPct":0,
  "enablingTool":"get_forecast_calibration"}
```

### Caller override / schema checks (`--seed 1`)

```
BAD_SUBJECT VALIDATION_ERROR {"field":"subjectId",
  "reason":"price forecasts need a crop subject with a market price"}
INVERTED_INTERVAL VALIDATION_ERROR {"message":"forecast interval bounds must be finite and ordered"}
CALLER_ACTUAL_ARG VALIDATION_ERROR {"tool":"submit_forecast",
  "issues":[{"path":"","message":"must NOT have additional properties"}]}
SELL_PRICE_ARG INVALID_SALE {"rejectionCode":"CALLER_PRICING_IGNORED",
  "ignoredArgs":["price"],"field":"price","reason":"spot price is engine-controlled"}
SELL_SIGNALREF_FORECAST NOT_FOUND {"crop":"corn","signalRef":"FC-0-1-1","rawCode":"UNKNOWN_ID"}
OBS_SALES_PRESENT true ["saleableLots","gradeDiscountLadder","assetSales","elevator"]
```

## Limits of this verification

- The full 365-day paired NAV run was not executed: the call-graph search
  establishes that no settlement or sale code reads forecasts, and the paired
  day-4 sale exercises the only sale action with and without a forecast.
- `lat.md/tests/**`, `plans/` and `deferred/` were not read, per the prompt.
- No files in `src/`, tests, catalogs, config or `lat.md/` were modified; only
  this report folder's markdown files were written.
