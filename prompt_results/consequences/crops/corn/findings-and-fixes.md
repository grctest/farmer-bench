# Findings and fixes — `corn`

Ranked Critical / High / Medium / Low. All evidence is source-verified unless noted.
No runtime probe was authorized or run.

## Resolved since prior audit

No prior audit artifacts were available in this workspace (`prompt_results/consequences/crops/` was
empty and prior reports are explicitly historical). Nothing is claimed resolved; the items below are
current-source findings.

---

## C-01 — Unharvested-corn carryover is never priced (High)

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (`:669-685`),
  `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (`:694-698`),
  `field-history.ts#unharvestedCarryoverFitnessFactor` (`:750-782`),
  `crop-completion.ts#applyPlantCompletion` (`:821-833`).
- **Why it matters:** the design says a planting row without a harvest yield marks an unharvested
  stand and haircuts the next crop's fitness. But history rows are only written at harvest
  (`crop-completion-harvest.ts:150-170`); `withPlantingHistoryQuality` has no caller; and the marker
  table contains only `pumpkin`/`dry_bean`. For corn the carryover factor is therefore always 1.
- **Exact fix:** call `withPlantingHistoryQuality(field, crop.id, completedClock.yearIndex)` when a
  stand is created in `applyPlantCompletion`, and add `corn`/`corn_early` to
  `UNHARVESTED_HISTORY_MARKERS` (or make the marker generic for any crop with a yield-less row).
- **Positive regression:** plant corn, never harvest, advance past day 365, plant corn again →
  `plantingFitness` must be < 1 by 0.06 and the alert must name the unharvested marker.
- **Negative regression:** plant and harvest corn in the same year, then plant corn again → no
  unharvested haircut (only the ordinary continuous-corn penalty applies).

## C-02 — Corn has no harvest-window gate, so a mature stand can be harvested years later (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-harvest.ts:326-370` (window enforced only for `dry_bean`,
  `sugar_beet`, or `year_offset >= 1`).
- **Why it matters:** the catalog harvest window Sep 20–Nov 10 is only a warning for corn. A stand
  that survives the year boundary can be harvested in a later year, so "neglect" converts into a
  delayed but still-paid harvest rather than a loss.
- **Exact fix:** extend the dated-window gate to every crop with `harvest.kind === 'date_range'`
  (with the same `OUTSIDE_HARVEST_WINDOW` code and enabling tool), or explicitly document and price
  out-of-window harvest with a stronger delay penalty.
- **Positive regression:** leave corn past Nov 10 → booking returns `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest inside Sep 20–Nov 10 → order is accepted.

## C-03 — `terminate_crop` clears an unharvested stand at no cost (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion.ts:1703-1713`.
- **Why it matters:** an agent can abandon a mature corn stand for free; no disposal fee, no
  history marker, no quality writedown is posted.
- **Exact fix:** on termination of a mature/unharvested stand, write a history row (see C-01) and
  charge a disposal/termination cost scaled to the standing biomass.
- **Positive regression:** terminate a mature stand → cash decreases and a marker is recorded.
- **Negative regression:** terminate a failed stand → no penalty beyond the already-spent seed.

## C-04 — Continuous-corn penalty can be dodged by not harvesting (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `yield.ts#consecutiveCornSeasons` (`:46-58`), `yield.ts#harvestedYield` (`:75-86`).
- **Why it matters:** consecutive seasons are counted from `fieldHistory`, which has no row for an
  unharvested year. Skipping harvest (then terminating) resets the count and avoids the 5–15%
  ceiling penalty.
- **Exact fix:** count seasons from planting records (C-01) rather than harvest-only rows.
- **Positive regression:** corn-corn-corn (one year unharvested) → third-year penalty 10%.
- **Negative regression:** corn-soy-corn → no continuous-corn penalty.

## C-05 — Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts#calibratedPlantingYieldFactor` (`:433-450`),
  `crop-completion.ts#applyPlantCompletion` (`:826-831`).
- **Why it matters:** the calibrated curve iterates only `lateTiers`. `PLANTING_SLOPES.corn`
  declares a `lossPerDayEarly` of 0.004 (`timing-curves.ts:39-44`), but for calibrated crops the
  legacy early slope is never applied, so planting before the optimum window costs nothing except
  the soil-temperature gate.
- **Exact fix:** add an early tier to `CALIBRATED_PLANTING_WINDOWS` and apply it symmetrically in
  `calibratedPlantingYieldFactor`.
- **Positive regression:** plant corn well before Apr 20 on warm soil → yield factor < 1.
- **Negative regression:** plant inside Apr 20–May 5 → yield factor exactly 1.

## C-06 — Heat-dome comment contradicts the calibrated corn threshold (Low)

- **Evidence class:** source-verified.
- **Symbols:** `agronomy.ts:1904-1913` (comment says "35 C for corn"), `timing-curves.ts:624-631`
  (`FLOWERING_HEAT_RULES.corn.thresholdC = 32`).
- **Why it matters:** a reader could implement to the comment and disagree with settlement.
- **Exact fix:** correct the comment to 32 °C (or change the rule deliberately in both places).
- **Positive regression:** a 33 °C flowering day increments `floweringHotDays`.
- **Negative regression:** a 31 °C day does not.
