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

## Enhancement pass

Re-verified by reading current source only (no runtime probe; seed 42, current
ruleset, "standard diversified farm", 365 days):

- F-1: `observe.ts:551-556` still passes no field/catalog option; `weather.ts:634-636`
  still gates the wet fields. Additional fact: the forecast truth calls
  `dailyWeather(seed, targetDay)` in the default `normal` regime
  (`weather.ts:597-598`), while realized reads are regime-aware
  (`weather.ts:1932-1977`, `observe-views.ts:1707-1717`).
- F-2: `wetStateForDay` callers are still only `dailyWeather` and
  `observe-views.ts:1717`; `weatherYearFor` (`weather.ts:1640-1659`) is exported
  with no production caller.
- F-3: the `rainfall-regime-farmer` lens is still the `soilLens` at
  `lifecycle-drivers-environmental.ts:782-788`.
- F-4: `AMES_ANCHOR.wetDayThresholdMm` is still 0.25 (`calibrated-weather.ts:30`)
  and the wet day is still the unfloored Markov state (`weather.ts:402-407`).
  Stationary wet-day probability computed from `WET_DRY_MARKOV` is ~0.393 /
  ~0.347 / ~0.322 / ~0.292 (MAM/JJA/SON/DJF), ~124 wet days/year at normal,
  versus the 101.8 anchor.
- F-5: the provisional-convention comment is unchanged
  (`calibrated-weather.ts:132-138`).
- F-6: `climateKind` is still not returned by `get_climate`
  (`observe-views.ts:1707-1713`, `:1783-1796`).
- NEW-01: `amesPrecipitationAnchorGapForSeason` pro-rates 959 mm linearly
  (`calibrated-weather.ts:53-67`) although the generator targets
  `MONTHLY_NORMALS` totalling 805 mm (`weather.ts:196-213`, `:391-401`).
  January normal (25 mm) is 56 mm behind the linear expectation by month end.

Not verified: the actual sub-0.25 mm wet-day share and any 365-day profit delta
(same limits as the original).

Queries used (scoped to `src/farmbench`):
`wetStateForDay|weatherYearFor`, `climateKind`, `potato`-style symbol greps are
not relevant here; direct reads of `calibrated-weather.ts:1-220`,
`weather.ts:190-460`, `weather.ts:545-681`, `weather.ts:1600-1680`,
`weather.ts:1900-1980`, `observe-views.ts:1660-1817`, `observe.ts:525-584`.

Evidence summary: all enhancement dispositions are source-verified
(arithmetic from source constants for F-4 and NEW-01). Confirmed 5, corrected 1
(F-4), invalidated 0, new 1 (NEW-01).
