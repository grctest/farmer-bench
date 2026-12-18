# Stage 2 — Pressure and infection model

**Result: fully functional.** Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | `pests.ts#leafWetnessHours` (878-903), `#diseaseInfectionPressure` (970-1003), `#pestDegreeDaysForDay` (850-872), `#pestWeatherGrowthFactor` (933-964); consumed by `crop-zones.ts#cropWeatherStress` (1848-1959) and `observability.ts#get_field_status` (685-686). | source-verified | yes |
| Reachable | A corn/corn_early stand in a susceptible stage (`vegetative`/`flowering`/`grain_fill`) selects GLS via `profileForCropState` in `cropWeatherStress:1915-1924`; wetness uses seeded daily weather, no hidden state. | source-verified | yes |
| Executed | `cropWeatherStress` is called every agronomy tick at `agronomy.ts:1612-1618`; `diseaseInfectionPressure` at `crop-zones.ts:1934-1946`; telemetry written by `withStandTelemetry` (`agronomy.ts:2081`, `crop-zones.ts:1803-1814`). | source-verified | yes |
| Effective | `infectionPressure` multiplies the daily quality product through `fieldPestQuality`'s disease factor `(1 + 0.5×infectionPressure)` (`agronomy.ts:1743-1750`) and selects the settled profile (`:1663-1678`). | source-verified | yes |
| Observable/recoverable | `get_field_status` publishes `leafWetnessHours` and `infectionPressure` (`observability.ts:685-686`); `scout_field` publishes `leafWetnessHours`, `degreeDayShare`, `pressureSource` (`field-work-advisory.ts:261-275`). | source-verified | yes |
| Settled/durable | `stand.infectionPressure` / `stand.leafWetnessHours` persist in state and survive the tick (`CropStandTelemetry`, `crop-zones.ts:1782-1800`); summary invariants run every tick (`tick.ts:109`). | source-verified | yes |
| Repeatable/economical | All draws are seeded/hash-addressed (`agronomy.ts:913-918`); formulas clamp to [0,1] and reject non-finite input (`pests.ts:981-990`, `884-897`). | source-verified | yes |

## Complete trace

- **Public tool / action / schema:** `scout_field` (advisory pressure read) and
  `get_field_status` (persisted pressure read). Both are provider-visible,
  phase `'*'`, and accept `fieldId` with optional `zoneId`.
- **Registration / availability predicate:** as stage 1; no pest-specific gate.
- **Handler / engine mutation:** `cropWeatherStress`
  (`crop-zones.ts:1848-1959`) computes:
  - `leafWetnessHoursValue = leafWetnessHours({precipMm: drought?0:precip,
    tMinC, tMaxC, humidityPct})` — rain `min(24, precip×2.5)`, dew
    `min(10, max(0,12−tMin)/100×humidity×1.5)` (`pests.ts:878-903`).
  - `diseaseProfile = profileForCropState(cropId, {weeds:0,insects:0,disease:1},
    {stage})` and only a `kind==='disease'` profile is accepted.
  - `infectionPressure = diseaseInfectionPressure({profile: GLS,
    degreeDays: stand.gddAccrued, leafWetnessHours, canopySusceptibility:
    CANOPY_SUSCEPTIBILITY_BY_STAGE[stage] ?? 0.65,
    inoculum: min(1, same-crop history length / 3)}) × (recentFungicide ? 0.3 : 1)`.
  - Formula (`pests.ts:991-1002`): `thermal = min(1, degreeDays/480)`,
    `wetness = clamp((leafWetnessHours − 6)/12, 0, 1)`,
    `canopy = clamp(input,0,1)`, `inoculum = clamp(input,0,1)`,
    result `clamp(thermal×wetness×canopy×(0.6+0.4×inoculum),0,1)`.
- **Scheduler / Night caller:** agronomy system (`tick.ts#CANONICAL_SYSTEM_ORDER`,
  slot `agronomy`) calls `cropWeatherStress` on every phase tick; the value is
  written to `field.cropStand` and consumed by yield/harvest later.
- **Persisted state / invariants:** `stand.infectionPressure`,
  `stand.leafWetnessHours`; `assertSummaryInvariants` each tick and
  `assertStateInvariants` on the Night-close cadence (`tick.ts:105-118`).
- **Observation / alert:** `pestEpidemiologyAdvice` labels its degree-day/
  wetness block `advisoryOnly: true` (`field-work-advisory.ts:267`) while
  `pressureSource:'persisted_infection'` discloses when the persisted value is
  used (`:272-275`).
- **Ledger / NAV settlement:** the persisted quality factor flows into the
  standing-crop value (`crop-valuation.ts#growingCropValueCents`) and later the
  harvested lot (stage 6); no direct cash posting at this stage.
- **Exact source symbol:** `src/farmbench/engine/crop-zones.ts#cropWeatherStress`
  (lines 1848–1959) and `src/farmbench/engine/pests.ts#diseaseInfectionPressure`
  (lines 970–1003).
- **Evidence class:** source-verified (no runtime probe).

## Findings

No blocker. The degree-day share used for settlement comes from
`stand.gddAccrued`, while `pestDegreeDayPressure` (with its 480-DD band) is an
advisory alternative only — see stage 3 and GLS-02 in
[findings-and-fixes.md](findings-and-fixes.md).
