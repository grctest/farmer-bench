# Verification

## Method

Read-only static audit of `src/farmbench` and the non-test `lat.md` docs. No `bash`, no live model provider, and no 365-day run was executed here.

## Per-finding evidence

| Finding | Verified by |
|---|---|
| F-1 | Read `observe.ts:551-556` (no catalog arg) and `weather.ts:634-636` (conditional fields). |
| F-2 | Grepped `wetStateForDay` callers: only `dailyWeather` and `observe-views.ts:1717`. |
| F-3 | Read `COUNTERFACTUAL_SPECS` at `lifecycle-drivers-environmental.ts:782-788`. |
| F-4 | Read `AMES_ANCHOR` (`calibrated-weather.ts:18-31`) and the precipitation draw (`weather.ts:402-407`). |
| F-5 | Read the doc comment at `calibrated-weather.ts:132-138`. |
| F-6 | Read `observe-views.ts:1707-1713`. |

## Not verified / limits

- Whether the Markov convention is actually inverted (F-5) needs the external source; it is reported as flagged, not proven.
- The magnitude of F-4 (how many wet days fall below 0.25 mm) was not simulated; it follows from the shape-0.65 Gamma having mass near zero.
- No numeric profit delta was produced (no execution permitted; lens defect F-3 blocks attribution anyway).
