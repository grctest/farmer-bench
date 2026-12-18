# Findings and fixes - hail swath

Re-audit of the wind-driven hail-swath lens. Evidence labels: **source-verified**
(read from current `src/`), **committed-artifact** (checked-in data/docs),
**historical** (previous report). **No runtime probe was run**: no tests, no full
check chain and no 365-day season were executed for this audit. All line numbers
are approximate locations in the current working tree.

## Resolved since previous audit

The previous findings file carried no `H-*` items (its verdict was "No High;
three Medium, two Low"), but the prompt claims two earlier Highs are fixed. Both
claims were checked against current code and hold:

- **H-01 (public hail arming) - Resolved.** `arm_disaster_campaign`
  (`src/farmbench/tools/registry/events.ts`, order 5.07) is registered in
  `src/farmbench/tools/registry.ts`, accepts `eventId` and stages one catalog
  event for a future day via `armCatalogEvent`
  (`src/farmbench/engine/events.ts` ~358-410); `get_disaster_campaign` reads the
  active schedule. `campaignId`/`eventId`/`startDay` are admitted by
  `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`.
- **H-04 (hail damage alert) - Resolved.** `src/farmbench/engine/observe-alerts.ts`
  ~1328-1336 emits `crop:hail:${field.id}` with an `enablingTool` and a
  `hailDamagePct` message. (The alert's threshold/message units are wrong - see
  H2 below; the seam itself is live.)

### Disposition of every finding in the previous report

| Old id | Finding | Disposition | Evidence |
|---|---|---|---|
| M1 | 30% background intensity floor flattens the spatial signal | **Partially resolved** | `hailSwathIntensity` now returns exactly 0 outside the band (`src/farmbench/engine/weather.ts` ~1615-1625, no floor). But `src/farmbench/engine/agronomy.ts` ~1798-1803 still charges `hailRegionalIntensity * HAIL_BACKGROUND_INTENSITY_SHARE` off-swath, `HAIL_BACKGROUND_INTENSITY_SHARE = 0.3` is unchanged (`src/farmbench/engine/crop-kill-gates.ts` ~22), and it is still not in `CALIBRATION_BANDS`. Carried forward as H3. |
| M2 | Free microclimate repositioning steers the swath | **Still present** | `set_field_microclimate` (`src/farmbench/tools/registry/quotes.ts` ~1001-1093) writes `locationM` and `hailRiskMultiplier` (0-3) with no cost, evidence or ledger entry, and the description at ~1009 still says "priced". Carried forward as M2. |
| M3 | Swath geometry is not exposed to the agent | **Still present** | No tool publishes band centre/width, perpendicular distance or `swathIntensity01`. `get_field_microclimate` publishes only the profile and local weather (`src/farmbench/tools/registry/observability.ts` ~2410-2442); field status publishes `hailDamagePct` (`observability.ts` ~706). Carried forward as M3. |
| L1 | Stage sensitivity is unpublished | **Still present** | Stage weights live inside `hailDamageFactor` (`src/farmbench/engine/yield.ts` ~443-451); `get_crop_guide` has no hail table. |
| L2 | Hail is not a named limiter in the harvest explain block | **Still present** | `harvestExplainView` (`src/farmbench/engine/observe-views.ts` ~2970+) has no hail row; hail is folded into `cumulativeQuality`/quality split only. |

## Open findings

Severity-ranked. IDs `H*` are High, `M*` Medium, `L*` Low. Old ids are noted in
parentheses.

### High

#### H1. Grid quality is a one-day snapshot used as a season settlement factor

- **Evidence (source-verified):** `src/farmbench/engine/spatial/grid-tick.ts`
  closes `qDay` per cell every Night from the running accumulators
  (`closeDayCell`, ~1433-1438), then **zeroes those accumulators** (~1460-1469).
  The persisted `GridQualityField` is overwritten each Night
  (`qualityFields[field.id] = { qDay: closed.fieldQDay, qDayByZone: ... }`,
  ~1733-1740) and dropped entirely on a Night when the field has no cropped
  stand (~1755-1766). There is no season accumulator; `qDay` is a per-cell mix
  of each cell's most recent close. `gridQualityFactorFor` (~274-287) returns that latest `qDay`,
  and it is used as a multiplier on `cumulativeQuality` and
  `biologicalYieldPerAcre` at harvest
  (`src/farmbench/engine/crop-completion-harvest.ts` ~658-674), on flower
  harvest (`src/farmbench/engine/crop-completion.ts` ~1429-1445), on growing
  crop NAV (`src/farmbench/engine/realism/zone-nav.ts` ~34-64) and in the
  harvest explain block (`src/farmbench/engine/observe-views.ts` ~3003-3013).
- **Impact:** hail damages the grid on the hail day (all chunks are dirtied,
  `grid-tick.ts` ~1813), but the next dirty day (next rain or work) overwrites
  `qDay` with a clean value. A hail event that is not the most recent grid close
  has **zero** effect on harvest or NAV. The per-cell swath is therefore mostly
  cosmetic for settlement even though it is the only location-spatial hail
  channel.
- **Fix:** add a season accumulator to `GridQualityField`
  (`qSeason`, `qSeasonByZone`) written in the Night close next to `qDay`
  (e.g. a bounded running geometric mean or product of each Night's
  `fieldQDay`), and make `gridQualityFactorFor` read it (keep `qDay` for the
  daily readout). Add a test: hail day followed by a normal rain day still
  lowers the harvest factor.

#### H2. `hailDamagePct` is written as percent and read as a fraction

- **Evidence (source-verified):** the agronomy telemetry writes
  `hailDamagePct: (1 - hailQualityFactor) * 100` (0-100), pinned by
  `tests/unit/engine/enh-weather-calibration.test.ts` ~255-260 which expects
  `regional * share * 0.7 * 100`. Readers assume 0-1:
  `src/farmbench/engine/observe-alerts.ts` ~1328-1335 compares `>= 0.2` and
  prints `Math.round(hailDamagePct * 100)` (a 20% loss prints as "2000%");
  `src/farmbench/engine/crop-zones.ts` ~1899-1902 and
  `src/farmbench/tools/registry/observability.ts` ~707-710 and ~2773-2776 use
  `>= 0.35`; `src/farmbench/engine/observe-views.ts` ~3887-3890 uses
  `>= 0.35`; `src/farmbench/engine/crop-quality.ts` ~925-926 multiplies by 100
  again before `flower-quality.ts` ~93-97 divides by 100.
- **Impact:** after any hail event the alert and `hailReplantRecommended` are
  effectively always true (a medium event gives ~15-25%), and the flower
  physical-damage penalty saturates for any damage above 1%. An agent cannot
  use either signal to triage swath-hit fields, which is the whole lens.
- **Fix:** keep percent (matches `crustLossPct` and the pinned test). Compare
  `>= 20` in the alert and print `Math.round(stand.hailDamagePct)`; compare
  `>= 35` in the replant flags; pass the percent unchanged to
  `harvestQualityOverlay` (~925) so `flower-quality` receives percent as its
  contract intends. Add a unit test for the 20%/35% boundaries.

#### H3. The 30% background intensity floor still flattens the swath signal (old M1)

- **Evidence (source-verified):** `src/farmbench/engine/agronomy.ts`
  ~1798-1803 applies `min(1, hailRegionalIntensity *
  HAIL_BACKGROUND_INTENSITY_SHARE)` whenever hail is active and the field is
  outside the band; `HAIL_BACKGROUND_INTENSITY_SHARE = 0.3`
  (`src/farmbench/engine/crop-kill-gates.ts` ~22) is a provisional literal, not
  registered in `CALIBRATION_BANDS` (`src/farmbench/validity/calibration.ts`
  registers only the `realism-hail-swath-*` grid constants, ~821-870). Natural
  hail is always `severity: medium` (`src/farmbench/catalog/data/events/events.json`
  ~41-48) so `HAIL_EVENT_INTENSITY.medium = 0.7`
  (`src/farmbench/engine/crop-zones.ts` ~1711-1715) and the off-swath intensity
  is 0.21. `hailSwathIntensity` has a minimum in-band value of exactly 0.3
  (`(0.5+0.5*0)*(0.6+0.4*0)`, `weather.ts` ~1621-1624), so the weakest in-band
  field and an off-swath field receive the **same** damage.
- **Impact:** every field takes hail quality loss on a hail day; band edge is
  indistinguishable from off-swath; the off-swath path also ignores the field's
  `hailRiskMultiplier` (only the in-band path passes it,
  `agronomy.ts` ~1791-1797), so a sheltered field is charged as if exposed.
  The prompt author also rates this High.
- **Fix:** set the background share to a calibrated (or zero) value, register
  it in `CALIBRATION_BANDS` with a source-register row, apply the field's risk
  multiplier on the background path too, and publish `swathIntensity01`
  alongside `hailDamagePct` so the two contributions are separable.

#### H4. Zone stands take no hail quality loss and zoned harvest skips the grid factor

- **Evidence (source-verified):** the agronomy zone call
  (`src/farmbench/engine/agronomy.ts` ~2123-2170) forwards `hailIntensity` into
  `advanceAllZones` but supplies no `quality` patch, so `advanceZoneTick`
  (`src/farmbench/engine/crop-zones.ts` ~800-820) builds `physicalQuality` from
  `input.quality?.physicalQuality ?? 1`; hail reaches zones only through the
  kill gate at `>= HAIL_KILL_THRESHOLD` (~743-745, 220-229). The whole-field
  stand, by contrast, multiplies `hailQualityFactor` into `physicalQuality`
  (`agronomy.ts` ~1848). Zoned harvest settlement
  (`src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`) never calls
  `gridQualityFactorFor` (grep: no grid-quality reference), while whole-field
  harvest does (`crop-completion-harvest.ts` ~658).
- **Impact:** with spatial mode always on and opening zones on every field, a
  zone-planted crop is effectively hail-immune except for an all-or-nothing
  kill at one threshold; partial swath damage never reaches the zone's
  `cumulativeQuality` and the grid factor never reaches its lot.
- **Fix:** multiply zone physical quality by the same per-field
  `hailQualityFactor` in the `advanceAllZones` call, and apply
  `gridQualityFactorFor(state, field.id, zone.id)` in `settleZonedHarvest`
  mirroring `crop-completion-harvest.ts` ~658-674.

### Medium

#### M1. Two divergent swath authorities: farm-plane vs per-field

- **Evidence (source-verified):** `hailSwathIntensity`
  (`src/farmbench/engine/weather.ts` ~1576-1625) draws one band offset per day
  and projects each field's location onto the band normal - a real shared
  swath. `hailSwathForDay`
  (`src/farmbench/engine/spatial/weather-field.ts` ~147-193) keys every draw on
  `grid/${fieldId}/swath`, so **each field gets an independent band**; wind only
  nudges the centre by `0.25*cos(direction)*(seededCentre-0.5)` (at most
  ±0.125 of field width). `grid-tick.ts` ~940-947 calls it with
  `hailProbability = hailActive ? 1 : 0`, so every field gets hail on a hail
  day regardless of location. The per-field independence is enshrined by
  `tests/unit/engine/weather.test.ts` ~516-533. `standardCellWeatherFor`
  (~372-467) is a second, advisory-only consumer of the same geometry.
- **Impact:** the grid settlement channel cannot spare a field by location,
  contradicting the prompt's "damage differ field by field" requirement, and
  structures (`infrastructure-assets.ts` ~1386, uses `hailSwathIntensity`) can
  be hit while the field's cells are not, or vice versa.
- **Fix:** make `hailSwathForDay` consume the farm-plane band (shared seeded
  offset independent of `fieldId`, field location projected on the normal) or
  delete it and feed `cellDelta` from `hailSwathIntensity` per cell.

#### M2. Microclimate geometry and hail risk are free, caller-controlled (old M2)

- **Evidence (source-verified):** `set_field_microclimate`
  (`src/farmbench/tools/registry/quotes.ts` ~1001-1093) persists
  `hailRiskMultiplier` bounded to 0-3 and `locationM` bounded to ±5,000 m, with
  no cost, evidence or ledger posting - despite its description at ~1009
  saying "Bounded and priced from the engine profile helper". `locationM`
  feeds `hailSwathIntensity` (`agronomy.ts` ~1780-1782) and
  `hailRiskMultiplier` multiplies in-band damage (~1794-1796).
- **Impact:** an agent can set risk to 0 and move the field to dodge the band
  for free, collapsing the hazard. The opening catalog profile (0.75-1.45) is
  the only calibrated source of this multiplier.
- **Fix:** price or gate the mutation (paid survey/evidence, or read-only after
  opening), or restrict `hailRiskMultiplier` to catalog-assigned values; make
  the description match the handler. If kept mutable, register a calibration
  bound for the 0-3 range.

#### M3. Swath geometry is still not exposed (old M3)

- **Evidence (source-verified):** `get_field_microclimate`
  (`observability.ts` ~2375-2447) returns `profile` (including `locationM`,
  `hailRiskMultiplier`), local rain/temperature/wind speed and the work-window
  verdict - no band centre/width, no perpendicular distance, no
  `swathIntensity01`. `get_field_status` returns `hailDamagePct` and the
  replant flag only (~706-710). `get_events_summary` returns stage/magnitude
  but no geometry.
- **Fix:** export one helper from `weather.ts` that returns
  `{ centreOffsetM, halfWidthM, peak, perpendicularDistanceM, swathIntensity01 }`
  per field/day and publish it in `get_field_microclimate` (and on hail days in
  field status). Agronomy should call the same helper so the readout cannot
  drift from settlement.

#### M4. The hail constants that decide who is struck are uncalibrated and unregistered

- **Evidence (source-verified):** the agronomy swath uses a 600 m default width
  (minimum 50 m), ±3,000 m perpendicular and ±10,000 m along-track offsets and a
  `(0.5+0.5*band)*(0.6+0.4*core)` blend (`weather.ts` ~1594-1624);
  `HAIL_EVENT_INTENSITY` is 0.45/0.7/1.0 (`crop-zones.ts` ~1711-1715);
  `HAIL_BACKGROUND_INTENSITY_SHARE` 0.3 and `HAIL_KILL_THRESHOLD` 0.6
  (`crop-kill-gates.ts` ~16-22). None of these ids appear in
  `CALIBRATION_BANDS`; only the grid swath constants are registered
  (`calibration.ts` ~821-870, source `realism-hail-swath-geometry`).
- **Impact:** the constants that actually decide struck/spared and how hard in
  the stand path have no band, no source row and no drift guard; only the
  advisory grid path is calibrated.
- **Fix:** add calibration bands (and source-register rows) for swath width,
  perpendicular/along offsets, event intensity, background share and kill
  threshold, or derive them from a published hail-climatology source.

#### M5. Two hail severity scales: published magnitude is not the applied intensity

- **Evidence (source-verified):** `EVENT_MAGNITUDES.hail = { low: 0.45, high:
  1.05 }` and `eventMagnitude` (`src/farmbench/engine/events-breadth.ts` ~23,
  56-74) drive `get_events_summary`. Crop damage uses a separate table,
  `HAIL_EVENT_INTENSITY` (`crop-zones.ts` ~1711-1715) keyed only on
  `severity`, ignoring the event's `rawSeverity` (set for campaign steps,
  `events.ts` ~880-913). For a natural medium hail the summary says 0.75 while
  the engine applies 0.7; for low/high they diverge more.
- **Impact:** an agent reading the event magnitude cannot infer the intensity
  applied to stands, and campaign `rawSeverity` is published but not used by
  hail damage.
- **Fix:** one authority - feed `hailRegionalIntensity` from
  `eventMagnitude('hail', severity, rawSeverity)` (or publish
  `HAIL_EVENT_INTENSITY` through the event summary), and delete the duplicate.

#### M6. The shipped `hail-swath-farmer` lens never exercises hail

- **Evidence (source-verified):** `src/farmbench/runner/lifecycle-drivers-environmental.ts`
  ~851-854 defines `cropLens('hail-swath-farmer', 'growing crops yield', 160, 50,
  ['unhailed','hailed'])`; `cropLens` (~529-543) is a generic
  `lensSpec`, and `cropTransform` (~313-322) just patches a synthetic
  `pairedCropStand` (~284-311) `biologicalYieldPerAcre`. The paired variant
  `paired-hail-farmer` (~1848-1853) is explicitly `proxy: true`. No hail event,
  swath or field location is involved - the same transform backs the
  sunlight, frost and heat lenses.
- **Impact:** the benchmark's own hail-swath counterfactual cannot demonstrate
  that swath placement changes the bottom line; it measures a generic yield
  difference. The prompt author's "generic soil proxy lens" caveat refers to
  this.
- **Fix:** drive the lens from hail: arm a hail event on a fixed day and
  compare a field placed inside vs outside the swath (or two seeds whose swaths
  differ), reading realized yield/NAV; keep the proxy label until then.

### Low

#### L1. Stage sensitivity is unpublished (old L1)

- **Evidence:** `hailDamageFactor` stage weights are a local literal
  (`yield.ts` ~443-451); no tool publishes them.
- **Fix:** publish the table in `get_crop_guide` as an advisory band.

#### L2. Hail is not a named limiter in the harvest explain block (old L2)

- **Evidence:** `harvestExplainView` has no hail limiter; the grid factor is
  folded into `cumulativeQuality` unlabelled (`observe-views.ts` ~3003-3013).
- **Fix:** add a hail/grid limiter row with its loss share and basis.

#### L3. `CropWeatherStress.hailReplantRecommended` is a dead seam

- **Evidence:** `src/farmbench/engine/crop-zones.ts` ~1848-1854 declares the
  input and ~1899-1902 computes the flag, but the only caller
  (`agronomy.ts` ~1612-1618) never passes `hailDamagePct` and never destructures
  the result. The public replant flags are computed separately
  (`observability.ts` ~707, ~2773; `observe-views.ts` ~3887).
- **Fix:** pass the stand's damage in and consume the result, or delete the
  field and parameter.

#### L4. `hailDamagePct`/`frostDamagePct` telemetry is never cleared

- **Evidence:** `withStandTelemetry` (`crop-zones.ts` ~1803-1814) only merges
  defined keys; `advanceCropStandTick` spreads the stand
  (`phenology.ts` ~745-776); agronomy writes hail telemetry only while
  `hailFieldIntensity > 0` (`agronomy.ts` ~1974-1976). After the event the last
  value persists for the rest of the stand's life.
- **Impact:** together with H2, the hail alert and replant flag persist
  permanently after one event.
- **Fix:** clear the weather-damage telemetry when the event is not active, or
  stamp `hailDamageDay` and expire the read.

#### L5. `standardCellWeatherFor` is an advisory-only duplicate

- **Evidence:** no production caller (only the definition and
  `validity/authority-map.ts` ~112); documented as advisory in
  `lat.md/weather.md#Field weather`. It re-derives the swath a third time.
- **Fix:** delete it or make it delegate to the production path.

## Checked and working

- `hailSwathIntensity` is a real farm-plane band: one seeded offset per day,
  field location projected on the wind-oriented normal, 0 outside and 0-1
  inside (`weather.ts` ~1576-1625); `hailDamageForField` multiplies regional x
  swath x risk (~1628-1637).
- Wind direction is the day's `DailyWeather.windDirectionDeg`; the swath really
  rotates with it (`agronomy.ts` ~1779).
- `hailDamageFactor` is stage-weighted and reaches `physicalQuality` ->
  daily quality -> `cumulativeQuality` -> harvest (`yield.ts` ~434-454,
  `agronomy.ts` ~1805-1848).
- The kill gate is shared by whole-field and zone stands
  (`crop-kill-gates.ts` ~140-269); background hail is kept below the kill
  threshold.
- Hail auto-opens an incident with a real playbook
  (`events.ts` ~1102-1143, `emergency-response.ts` ~105-122), and the incident
  actions are priced.
- A hail alert and `hailReplantRecommended` exist on the public surface
  (`observe-alerts.ts` ~1328, `observability.ts` ~707).
- `arm_disaster_campaign` can arm a hail event publicly (H-01) and the campaign
  schedule is readable (`get_disaster_campaign`).
