# 03 — Forecast submission

## Live tool and persistence

`submit_forecast` is registered at
`src/farmbench/tools/registry/info-economy.ts:1272` and is available in every
phase (`phase: '*'`). It reads:

- `variable` (or subject fallback), parsed by `parseForecastVariable`;
- `subject_id` / `subjectId` / `crop` for a price subject;
- `targetDay` / `target_day` / `day`, or `horizonDays` / `horizon_days`
  relative to the current day;
- `targetYearIndex` / `target_year`;
- `value` / `forecastValue`;
- `p10` and `p90` (both required together).

It calls `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:330`),
which validates target date, finite value, ordered interval, price positivity
and required crop subject. The result is appended to
`extendedSystems.infoNetwork.forecastSubmissions` and to the public
`state.forecasts` seam via `toForecastRecordState`
(`src/farmbench/tools/registry/info-records.ts:146`), which preserves the
quoted unit (`cents/bu` for corn, via `marketPriceUnit`).

The tool also immediately returns a calibration report and interval coverage
computed over the retained submissions.

## Runtime probe (`--seed 1`)

```json
{
  "submission": {
    "id": "FC-0-1-1",
    "submittedAt": { "yearIndex": 0, "day": 1 },
    "targetYearIndex": 0,
    "targetDay": 10,
    "variable": "price",
    "value": 520,
    "p10": 480,
    "p90": 560,
    "subjectId": "corn"
  },
  "pending": 1,
  "calibration": { "verified": 0, "pending": 1 }
}
```

The forecast appeared in the observation (`v6.forecast.subjects: ["corn"]`) and
`get_forecast_calibration` reported it pending until the target day's close.

## Defects in submission

1. **ID collision at the cap.** The id is
   `FC-${yearIndex}-${day}-${(forecastSubmissions?.length ?? 0) + 1}`
   (`info-economy.ts:1373`), while the retained array is sliced to
   `FORECAST_SUBMISSION_LIMIT` (`marketing-plan.ts:41`, value **400**). Once
   400 submissions are retained, the next submission gets suffix 401 and every
   later submission on the same day repeats the same id. `assertForecasts`
   (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:317`)
   rejects duplicate ids, so the 401st submission would fail state invariant
   enforcement.
2. **Doc/code cap mismatch.** `lat.md/marketing-channels.md#Marketing plans`
   says the read tool keeps the newest `FORECAST_SUBMISSION_LIMIT` **(500)**
   submissions; the constant is **400**.
3. **Undocumented tool surface.** No `lat.md` file names `submit_forecast` (see
   [01-orientation.md](01-orientation.md)).

## Fixes

- Replace the length-based id with a monotonic sequence (e.g. derive the max
  suffix from the retained rows or persist a counter) in `info-economy.ts`.
- Correct the `(500)` reference in `lat.md/marketing-channels.md`.
- Add `submit_forecast` / `get_forecast_calibration` to
  `lat.md/tool-catalog.md`.
