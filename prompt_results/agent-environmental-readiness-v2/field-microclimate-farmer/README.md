# Field-microclimate farmer - agentic readiness audit (v2)

Lens: whether per-field frost pockets, elevation, hail exposure and drydown rate make
identical regional weather produce different field outcomes over a 365-day season.
Workspace: `/workspace/farmer-bench`, current tree. Prompt:
`prompts/environmental-prompts/21-field-microclimate-farmer.md`.

Evidence discipline: source-only audit. No app run, dispatcher probe, test suite or live
model provider was used. Claims are source-verified (`file#symbol`, line numbers as
observed) or committed-artifact; runtime behaviour is marked **not re-probed**.

## Overall verdict

**Workable with caveats.** The field-level microclimate profile is real and reaches
settlement on several paths: `weather.ts#fieldWeather` applies elevation and frost pocket
to temperature and precipitation, `weather.ts#hailDamageForField` multiplies regional hail
by a per-field risk multiplier on the in-band agronomy path, and the per-field
`drydownRatePctPerDay` overrides harvest moisture in both whole-field and zoned
completion. The profile read/write tools are registered and bounded.

The caveats are structural, not cosmetic:

- the harvest frost gate is still regional: `water-operations.ts#frostHarvestGateForField`
  has no production caller and both harvest tools call `weather.ts#frostHarvestGate` with
  `dailyWeather(seed, day).tMinC`;
- fields acquired through leases or land auctions are created without any microclimate
  profile, so only the opening field carries a catalog profile;
- several live operational paths (spray deposit, scouting, spray stop, drift geometry,
  field-work advisory) call `fieldWeather` without the resolved profile;
- the sub-field grid tick only receives the profile under the opt-in
  `microclimateGridCouplingEnabled` flag, while the profile-aware
  `weather-field.ts#standardCellWeatherFor` has no production caller.

- Technical result: the profile surface is exposed and three of four attributes have live
  consumers; resolution is inconsistent across the operational loop.
- Economic result: two fields under one forecast can differ in frost risk, hail damage and
  harvest moisture, so sequencing has value, but the edge is bounded (frost offset
  +/-3 C, elevation effect +/-1.5 C, hail 0..3x, drydown 0..10 points/day) and the default
  opening has a single field.
- Runtime result: **not re-probed**; no profitability claim is made.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Profile, location and local-vs-regional weather readable; acquired fields read neutral |
| 2 Field resolution | [stage-2-field-resolution.md](stage-2-field-resolution.md) | Regional forecast resolves per field through elevation/frost/convective distance; callers disagree |
| 3 Frost and elevation | [stage-3-frost-elevation.md](stage-3-frost-elevation.md) | Applied to stand risk; harvest frost gate ignores it |
| 4 Hail exposure | [stage-4-hail.md](stage-4-hail.md) | Multiplier applied in-band; background branch and default cell layer ignore it |
| 5 Drydown | [stage-5-drydown.md](stage-5-drydown.md) | Real moisture trajectory; rate per field, weather regional |
| 6 Differential harvest | [stage-6-differential-harvest.md](stage-6-differential-harvest.md) | Moisture differentiates; frost gate does not |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Bounded real value; not demonstrated profitable |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 0, Medium 4,
Low 4.

## Primary evidence

- `src/farmbench/engine/weather.ts` - `FieldWeatherProfile`, `MICROCLIMATE_CATALOG`,
  `fieldWeather`, `weatherForField`, `fieldLocationFromId`, `hailSwathIntensity`,
  `hailDamageForField`, `frostHarvestGate`, `frostPocketOffsetForProfile`,
  `microclimateForIdentity`, `microclimateCentroidGapM`,
  `publishedFieldWeatherForField`.
- `src/farmbench/engine/agronomy-field-weather.ts` - `settleFieldWeatherAndSoil`.
- `src/farmbench/engine/agronomy.ts` - hail in-band/background branch, per-zone weather.
- `src/farmbench/engine/spatial/weather-field.ts` - `cellDelta`, `cellWeatherInputs`,
  `standardCellWeatherFor`, `hailSwathForDay`.
- `src/farmbench/engine/spatial/grid-tick.ts` - `updateDirtyChunks`,
  `microclimateGridCouplingEnabledFor` branch.
- `src/farmbench/engine/harvest-moisture.ts`, `crop-completion.ts`,
  `crop-completion-harvest.ts`, `crop-zone-commit.ts` - drydown and harvest moisture.
- `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` - stored-grain
  aeration EMC (not field drydown).
- `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate`,
  `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate`,
  `src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook`.
- `src/farmbench/engine/observe-views.ts` - `FieldObservation.microclimate` publication.
