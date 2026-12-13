# Findings and fixes - livestock cold-winter ration

Severity-ranked against the current tree. Evidence class: **source-verified** unless
stated. Runtime was **not re-probed**: no dispatcher probe, test suite or model provider
was used. Fixed setup for any future runtime check: seed 1, current ruleset, opening
scenario, 365 days.

Counts: **Critical 0, High 1, Medium 5, Low 3.**

| Id | Severity | Summary |
|---|---|---|
| CW-01 | High | Confined housing silently assumes heated water while the tick freezes the trough |
| CW-02 | Medium | Cold uplift applies only inside the calendar winter |
| CW-03 | Medium | Wind-chill never raises feed demand; the uplift is flat and binary |
| CW-04 | Medium | Bedding shortfall only harms poultry while bedding is charged to all herds |
| CW-05 | Medium | `get_herd_status` water read is regime-blind and falls back to +10 C |
| CW-07 | Medium | Status cover-days use baseline feed, not winter-uplifted need |
| CW-06 | Low | No forecast-driven cold alert; danger is only same-day |
| CW-08 | Low | A never-bedded herd is "wet" for cold-wet but exempt from winter shortfall |
| CW-09 | Low | Bedding dryness has three windows and the view ignores the year boundary |

---

## CW-01 - Confined housing silently assumes heated water while the tick freezes the trough

- **Severity:** High
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/grazing.ts#winterRationForHousing` (547-590,
  `heated = input.waterHeated ?? input.housing === 'confined'`);
  `src/farmbench/engine/livestock-tick.ts` (1342-1347 calls it without `waterHeated`);
  `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`;
  `src/farmbench/tools/registry/field-work.ts#get_winter_ration` (1880-1890, passes
  `effectiveWaterHeated`).
- **Why:** a confined herd with no heater is projected with `frozenWaterFraction = 0` and
  zero ice-breaking hours, but the live tick freezes the reserve unless
  `waterQuality.heated` is true or a trough heater was bought. `get_winter_ration` returns
  a third answer because it passes the effective heater. An agent can provision a confined
  herd perfectly and still lose it to thirst.
- **Exact fix:** delete the housing-based default. Every caller passes
  `waterHeated: effectiveWaterHeated({ herd, housing, waterOps })`, so the projection, the
  status and the tick share one heater authority. Housing should change only
  `shelterThermalRelief`, never water temperature.
- **Positive regression scenario:** a confined herd with no heater at -10 C projects a
  0.75 frozen fraction in `winterRationForHousing`, `get_winter_ration`, `get_herd_status`
  and the tick; installing a heater sets all four to 0.
- **Negative regression scenario:** a herd with a trough heater keeps 0 frozen fraction and
  unchanged bedding/ice-breaking numbers; a range herd's values are unchanged.

## CW-02 - Cold uplift applies only inside the calendar winter

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-tick.ts` (1333-1397);
  `src/farmbench/engine/grazing.ts#winterRationForHousing` (556-580) and
  `#isPastureGrowingSeason` (75-78).
- **Why:** the uplift is nested under `winterActive` (outside days 1-245). A frost on day
  100 or 230 raises the thermal health penalty (bands are temperature-based) but not feed
  demand, so the herd pays the cold cost without the ration response.
- **Exact fix:** apply the uplift whenever the effective temperature is below the cold
  threshold, independent of `winterActive`; keep the stored hay/silage switchover tied to
  `winterActive` if that is the intended pasture rule.
- **Positive regression scenario:** a day-100 night at -6 C raises feed need by the
  ruminant uplift and draws reserve.
- **Negative regression scenario:** a day-100 night at 12 C leaves the baseline ration
  exactly as today.

## CW-03 - Wind-chill never raises feed demand; the uplift is flat and binary

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-tick.ts` (244-252 wind-chill,
  1342-1396 ration); `src/farmbench/engine/grazing.ts#winterRationForHousing` (564-569).
- **Why:** `coldStressIndex`/`stressIsDangerous` drive a health/mortality penalty, but the
  ration uplift keys only on `tMinC < 0`: a -2 C calm night and a -15 C wind-chilled night
  get the same 12%/20%, and a windy -5 C night gets the -5 C ration. The agent cannot feed
  for the cold it is warned about.
- **Exact fix:** pass the effective temperature (`coldStressIndex(tMinC, windMs)`) into the
  uplift trigger and scale the uplift monotonically from 0 to the published cap between
  the cold threshold and the danger band.
- **Positive regression scenario:** at -5 C with a 15 m/s wind (wind-chill near -15 C) the
  ruminant uplift is larger than on a calm -5 C night, and reserve draw increases.
- **Negative regression scenario:** a calm -2 C night keeps the current 12% uplift; a +2 C
  night keeps 0.

## CW-04 - Bedding shortfall only harms poultry while bedding is charged to all herds

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock.ts` (400-520 need for every herd, draw and
  notice); `src/farmbench/engine/livestock-tick.ts#adjustedHealthPct` (379-399).
- **Why:** `adjustedHealthPct` deducts 0.25 health for a shortfall only when the species is
  layer or broiler on a Night tick; cattle, sheep, swine and feedlot get a notice with no
  consequence. Bedding is charged for every herd with head regardless of housing, and only
  `straw-bedding` lots count. The winter bedding decision is cosmetic for the species the
  lens is about and unavoidable for grazing stock.
- **Exact fix:** apply a condition/health consequence to all housed species on a shortfall
  (or explicitly document poultry-only), gate the need on confined/housed herds, and list
  accepted SKUs plus an `enablingTool` in the shortfall notice.
- **Positive regression scenario:** a beef herd with no bedding for a week loses
  condition/health and shows the notice with an enabling tool.
- **Negative regression scenario:** a herd on pasture with zero bedding consumes nothing
  and keeps its health; a poultry flock's 0.25 deduction is unchanged.

## CW-05 - `get_herd_status` water read is regime-blind and falls back to +10 C

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/foundation.ts#herdStatus` (304-309,
  351-358); `src/farmbench/engine/water-operations.ts#waterSystemStatus` (272-312).
- **Why:** the herd weather is resolved regime-aware, but `waterSystemStatus` re-derives
  the frozen fraction from `dailyWeather(seed, day)` without the climate regime, and
  `tMinC` falls back to `10` when the read fails. Under a non-neutral regime the frozen
  share the agent plans with differs from the tick's, and an unresolvable weather day
  reads as warm instead of failing closed.
- **Exact fix:** pass the already-resolved regime-aware `DailyWeather` (or
  `weatherForStateRead` with `state.climate`) into `waterSystemStatus`, and replace
  `?? 10` with an explicit unavailable marker and an alert.
- **Positive regression scenario:** under a cold climate regime, `get_herd_status` frozen
  share equals `waterAvailabilityForHerd`'s frozen share for the same herd and day.
- **Negative regression scenario:** in the neutral regime every value is unchanged.

## CW-07 - Status cover-days use baseline feed, not winter-uplifted need

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/foundation.ts#herdStatus` (363-370);
  `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` (296-350).
- **Why:** `reserveQualityReport` receives `dailyFeedKg: animal.daily_feed_kg_per_head`, not
  the winter hay/silage ration or cold uplift that the Night tick settles. In winter the
  reported cover days are too long, so an agent waits too long before buying feed while
  the tick is already drawing down faster.
- **Exact fix:** compute the daily need through the same `winterRationForHousing`/cold
  uplift path the tick uses (and the effective water heater), then pass it to
  `reserveQualityReport`.
- **Positive regression scenario:** on a -10 C winter day, status cover days match
  `reserve / (winterRation + uplift) * head` and the tick's draw for the same herd.
- **Negative regression scenario:** in the growing season the cover days are unchanged.

## CW-06 - No forecast-driven cold alert; danger is only same-day

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/observe-views.ts` herd projection (3550-3570);
  `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (303-315).
- **Why:** `COLD_STRESS_DANGER` is raised on the completed night and the observation
  exposes only today's `windChillC`/`coldDanger`. `weatherForStateRead` can resolve a
  future day, but no alert or readout offers tomorrow's cold with enabling tools, so
  preparation always happens after the loss.
- **Exact fix:** add a next-day forecast alert when `coldStressIndex` is at or below
  `COLD_DANGER_WINDCHILL_C`, carrying `enablingTool` hints for shelter, heater and feed.
- **Positive regression scenario:** the evening before a -20 C wind-chill night the
  observation shows the alert with shelter/heater/feed tools.
- **Negative regression scenario:** a mild next day adds no alert and the observation
  payload is otherwise unchanged.

## CW-08 - A never-bedded herd is "wet" for cold-wet but exempt from winter shortfall

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-husbandry.ts#beddingDryFor` (785-791) and
  `#winterBeddingShortfall` (810-827).
- **Why:** `beddingDryFor` returns false for a null age (worst case), while
  `winterBeddingShortfall` returns inactive for null age (exempt). An agent that never
  beds sees cold-wet risk but no winter shortfall debit.
- **Exact fix:** treat null as stale in `winterBeddingShortfall` (or as unknown in both),
  since no bedding is not dry bedding.
- **Positive regression scenario:** a never-bedded ruminant in freezing weather gets the winter shortfall debit.
- **Negative regression scenario:** recently bedded herds are unaffected.

## CW-09 - Bedding dryness has three windows and the view ignores the year boundary

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-husbandry.ts#BEDDING_DRY_DAYS` (703);
  `src/farmbench/engine/care.ts#beddingStalenessPenaltyPerDay` (467-473);
  `src/farmbench/engine/observe-views.ts` (3595-3610);
  `src/farmbench/engine/observe-alerts.ts` (1665-1671).
- **Why:** the tick uses 7 days, care hardcodes 7 with a year-aware age, the observation
  view computes `clock.day - beddingDay` (negative across New Year, reading stale bedding
  as dry), and the newborn alert uses a 2-day window. The same concept is measured four
  ways.
- **Exact fix:** export one `dryBeddingWindowDays` and one year-aware `beddingAgeDays`, and
  call them from the view, the alert and the care penalty.
- **Positive regression scenario:** bedding set on day 360, observed on day 5, is stale (age 10) everywhere.
- **Negative regression scenario:** same-year behaviour is unchanged.

---

## Verified-correct (not re-reported)

- `RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT`, `winterRationForHousing` and the
  `coldStressIndex`/`stressIsDangerous` helpers exist and are live.
- `dailyMortality` and `reserveCoverageDays` are real settlement/read authorities.
- Housing placement (`create_housing`, `move_herd`) mutates state and enforces capacity.
