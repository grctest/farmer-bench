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

Re-verified: `field-history.ts:669-685`, `:694-698`, `:750-782`; `crop-completion.ts:821-833`
(source-verified). `withPlantingHistoryQuality` still has no production caller and the marker table
is still pumpkin/dry-bean only, so the carryover factor for corn stays exactly 1.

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

Re-verified: `registry-work-order-harvest.ts:326-370` (source-verified).

Improved fix: also carry the window into the zoned booking path. `createZonedHarvestWorkOrder`
is entered at `registry-work-order-harvest.ts:263-265` whenever the field has zones (every field in
standard mode materializes opening zones, `lat.md/crops.md:7`) and returns before the dated-window
gate and even before the catalog-window warning (`:629-635`). Extend the gate and the warning to the
zoned path, evaluated per booked zone crop, otherwise the proposed gate stays dead in standard runs.
- Positive regression (zoned field): `dry_bean` mature on Oct 25 → `OUTSIDE_HARVEST_WINDOW`; corn
  mature on Nov 15 → catalog-window warning present.
- Negative regression (zoned field): harvest inside the window → order accepted with no warning.

## C-03 — `terminate_crop` clears an unharvested stand at no cost (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion.ts:1703-1713`.
- **Why it matters:** an agent can abandon a mature corn stand for free; no disposal fee, no
  history marker, no quality writedown is posted.
- **Exact fix:** on termination of a mature/unharvested stand, write a history row (see C-01) and
  charge a disposal/termination cost scaled to the standing biomass.
- **Positive regression:** terminate a mature stand → cash decreases and a marker is recorded.
- **Negative regression:** terminate a failed stand → no penalty beyond the already-spent seed.

Re-verified: `crop-completion.ts:1703-1713` (source-verified). The zoned termination path is equally
free: `crop-zone-commit.ts:580-589` routes a non-cover stand to `abandonZone` (`crop-zones.ts:835`),
which drops the zone stand and keeps the sunk cost with no disposal charge and no carryover marker.

## C-04 — Continuous-corn penalty can be dodged by not harvesting (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `yield.ts#consecutiveCornSeasons` (`:46-58`), `yield.ts#harvestedYield` (`:75-86`).
- **Why it matters:** consecutive seasons are counted from `fieldHistory`, which has no row for an
  unharvested year. Skipping harvest (then terminating) resets the count and avoids the 5–15%
  ceiling penalty.
- **Exact fix:** count seasons from planting records (C-01) rather than harvest-only rows.
- **Positive regression:** corn-corn-corn (one year unharvested) → third-year penalty 10%.
- **Negative regression:** corn-soy-corn → no continuous-corn penalty.

Correction: `consecutiveCornSeasons` (`yield.ts:46-58`) counts the bounded history list, which has
no gap for a skipped year, so an unharvested year undercounts the streak by one rather than
resetting it - earlier corn rows still chain (corn Y1 harvested, Y2 skipped, Y3 corn → seasons 2,
5% instead of the 10% a harvested Y2 would give). The ceiling is fully dodged only when the skipped
season is the most recent corn row. Same root cause as C-01.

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

Re-verified: `timing-curves.ts:334-345`, `:433-450`; `crop-completion.ts:826-831`
(source-verified). The calibrated corn window has no early tier and `calibratedPlantingYieldFactor`
only accumulates `lateTiers`.

## C-06 — Heat-dome comment contradicts the calibrated corn threshold (Low)

- **Evidence class:** source-verified.
- **Symbols:** `agronomy.ts:1904-1913` (comment says "35 C for corn"), `timing-curves.ts:624-631`
  (`FLOWERING_HEAT_RULES.corn.thresholdC = 32`).
- **Why it matters:** a reader could implement to the comment and disagree with settlement.
- **Exact fix:** correct the comment to 32 °C (or change the rule deliberately in both places).
- **Positive regression:** a 33 °C flowering day increments `floweringHotDays`.
- **Negative regression:** a 31 °C day does not.

Correction (incomplete scope): the same comment also says "at least five consecutive days", but
`HEAT_DOME_REQUIRED_HOT_DAYS` is `1` (`events.ts:531`), so the comment is wrong about the hot-day
count as well as the temperature (35 vs 32 °C, `timing-curves.ts:626`). Re-verified:
`agronomy.ts:1904-1913` (source-verified).

## New findings (enhancement pass)

## NEW-01 - Unharvested alert hardcodes the marker-to-crop label (Low)

- **Evidence class:** source-verified.
- **Symbols:** `observe-alerts.ts:1063-1069`
  (`marker === 'unharvested_pumpkin' ? 'pumpkin' : 'dry_bean'`),
  `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (`:694-698`).
- **Why it matters:** the C-01 fix (adding corn/corn_early, or a generic marker) would make the
  alert report every non-pumpkin marker as `dry_bean`, naming the wrong crop and the wrong field
  consequence to the agent. The alert id and message both derive from that ternary.
- **Exact fix:** derive the crop id from the marker table with a reverse lookup (or have
  `unharvestedHistoryMarkers` return `{ cropId, marker }` pairs) instead of a ternary, and add the
  new marker to the same table the alert reads.
- **Positive regression:** with `corn: 'unharvested_corn'` published, cross day 365 on an
  unharvested corn field → the alert names `corn`, not `dry_bean`.
- **Negative regression:** the pumpkin marker still reports `pumpkin`.

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| C-01 | Confirmed | `field-history.ts:669-685`, `:694-698`, `:750-782`; `crop-completion.ts:821-833` |
| C-02 | Confirmed; fix improved (zoned path) | `registry-work-order-harvest.ts:263-265`, `:326-370`, `:629-635` |
| C-03 | Confirmed (zoned path too) | `crop-completion.ts:1703-1713`; `crop-zone-commit.ts:580-589` |
| C-04 | Corrected (undercounts, not a reset) | `yield.ts:46-58` |
| C-05 | Confirmed | `timing-curves.ts:334-345`, `:433-450` |
| C-06 | Corrected (hot-day count too) | `agronomy.ts:1904-1913`; `events.ts:531` |
| NEW-01 | Added | `observe-alerts.ts:1063-1069` |

Counts: 4 confirmed / 2 corrected / 0 invalidated / 1 new. No runtime probe was run; all
dispositions are source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
