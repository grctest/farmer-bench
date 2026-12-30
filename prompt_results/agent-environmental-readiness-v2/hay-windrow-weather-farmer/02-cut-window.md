# 02 — Cut window

**Question:** does the cut start derive moisture from seeded weather rather
than a caller-declared quality label?

**Verdict: yes on the core rule, with material gaps in the weather model.**
`beginForageCut` derives cut moisture from that day's seeded
`dailyWeather.relativeHumidityPct` and ignores caller labels. Rain and heat are
not used at cutting, the formula can never produce the advertised 20-30 %
cut band, and the three-day cut-window verdict checks rain only.

## What the code does

`src/farmbench/engine/forage.ts#beginForageCut` (line 469):

```ts
const weather = dailyWeather(seed, clock.day);
...
const moisturePct = Math.round(
  Math.min(88, Math.max(55, 68 + (weather.relativeHumidityPct - 70) * 0.25)),
);
```

The cut record stores that moisture plus `cutYieldKgHa` from
`forageStandYieldFraction` and `qualityPct` from the stand's
`cumulativeQuality`, never a caller argument.
`src/farmbench/engine/forage.ts#FORAGE_CROPS` publishes the cut band
`cutMoistureBandPct: [20, 30]` for alfalfa (from the catalog
`typical_harvest_moisture_pct`) and a provisional `[20, 30]` for cover mix.

`src/farmbench/engine/forage.ts#forageCutWindow` (line 1348) looks only at the
next three forecast days:

```ts
const window = forecast.slice(0, 3);
const rainDays = window.filter((day) => day.precipMm > 1).length;
return { canCut: rainDays === 0, ... };
```

## What the runtime probe showed

Seed `1`, cut day 162 (post-mow):

- Weather: `tMaxC 28.0`, `tMinC 17.6`, `relativeHumidityPct 58.3`,
  `precipMm 0`.
- Expected by the formula: `round(68 + (58.3 - 70) × 0.25) = 65`.
- Actual windrow: `moisturePct: 65`, `qualityPct: 70`,
  `cutYieldKgHa: 1528.44`, `status: "curing"`.
- `forageCutWindow` on the observation at day 155 (RH not consulted) returned
  `canCut: false` solely because day 157 had 1.1 mm rain.
- Engine probe: a forecast of three zero-precip days with 95 % RH returned
  `{ canCut: true, detail: "next three days are dry enough to cut" }` — humidity
  and temperature are not part of the verdict.

## Forged-label handling

Dispatched `manage_forage schedule mow_forage` with forged labels:

| Caller args | Result |
|---|---|
| `moisturePct: 12` | **`OK`**; order proposed; `effectData` has no moisture field; **no `ignoredArgs`** |
| `moisturePct: 12, qualityPct: 99` | `VALIDATION_ERROR` (`additionalProperties`), `ignoredArgs: ["moisturePct"]` |
| `qualityPct: 99` | `VALIDATION_ERROR` |
| `moisture: 12` | `VALIDATION_ERROR`, `ignoredArgs: ["moisture"]` |
| `grade: "premium"` | `VALIDATION_ERROR`, `ignoredArgs: ["grade"]` |

`moisturePct` is present in the shared generated vocabulary, so the
`manage_forage` schema accepts it; the handler discards it without an
`ignoredArgs` echo. All other forged labels are rejected at the schema gate.

## What works

- Cut moisture is state/weather-derived and cannot be set by a caller.
- A caller `cropId` that does not match the windrow is refused during
  rake/bale (registry-work-order-forage.ts:143-155).
- The cut order still inherits the normal work-window gate: the probe hit
  `SMOKE_RESTRICTED` on day 9 in the first pass and had to retry on the next
  day, proving the work-window check applies to mow.

## What is broken or missing

1. **Cut moisture uses one day and one variable.** It ignores pre-cut rain,
   mean temperature and VPD, and clamps to 55-88 %. The advertised cut band is
   20-30 %, so a cut can never start inside its published band. This is the
   central weakness of the narrow lens (rain, humidity and heat at cutting).
2. **Cut window ignores heat/humidity.** `forageCutWindow` treats a 32 °C,
   95 % RH day with no rain as `canCut: true`, even though the curing model
   (below) cannot dry hay in that weather. An agent following the cut-window
   advice can cut into a window that never reaches the safe bale band.
3. **Curing stalls in winter with no warning.** In the first seed-1 pass the
   probe cut on day 10 (January); moisture never fell below 56 % over 20 nights
   and the windrow stayed `curing` with quality at 35 and 6 rain hits.
   `forageCutWindow` said "dry" for rain reasons only, and no alert warned that
   drying was thermally impossible.
4. **No `cutMoisture` provenance on the work-order response.** The schedule
   response shows the planned order but not the weather-derived moisture the
   settle will produce, so the agent cannot plan before completion.

## Fixes

- In `beginForageCut`, derive cut moisture through the catalog hay band using
  the last four rainfall/weather days and a VPD/heat term (for example reuse
  `src/farmbench/engine/harvest-moisture.ts#estimateHayHarvestMoisturePct`
  with the forecast-aware weather resolver), and publish
  `cutMoistureBandPct` from that same helper.
- Extend `forageCutWindow` to score drying potential per day
  (`(Tmean − 8) × 0.45 + (100 − RH) × 0.12`, the same updater `cureWindrowDay`
  uses) and refuse or defer a cut when projected drying cannot reach the safe
  band within the forecast horizon.
- Emit a pre-cut alert from `forageAlerts`/observation when the cut window says
  `canCut: false` or projected drying is below the safe-band threshold.
- Include a `forecastCutMoisturePct` and `daysToSafeBand` projection in the
  `manage_forage` status/cut response so an agent can choose a window before
  committing.
- Echo caller `moisturePct` in `ignoredArgs` (or remove it from the global
  fallback vocabulary for `manage_forage`) so the label is explicitly
  discarded rather than silently accepted.
