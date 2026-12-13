# Findings and fixes - corn

Severity-ranked. All evidence is **source-verified** unless stated; runtime is **not
re-probed**. Counts: Critical 0 - High 1 - Medium 4 - Low 1.

## Resolved since prior audit

| Prior id | Status | Current evidence |
|---|---|---|
| C-01 unharvested carryover unpriced | Still open | `field-history.ts#withPlantingHistoryQuality` (:685) has no production caller; `UNHARVESTED_HISTORY_MARKERS` (:710-714) lists only `pumpkin`/`dry_bean`; `unharvestedCarryoverFitnessFactor` (:766) therefore returns 1 for corn. |
| C-02 no harvest-window gate | Still open | `registry-work-order-harvest.ts` enforces the dated window only for `dry_bean`, `sugar_beet` or `year_offset >= 1` (:324-360); the catalog window is a warning (:627). The zoned path returns earlier (:262). |
| C-03 free termination | Still open | `crop-completion.ts` `terminate_crop` clears the stand with no charge, history row or writedown (:1721-1734). |
| C-04 continuous-corn dodge | Still open (corrected: undercounts) | `yield.ts#consecutiveCornSeasons` (:46-59) counts harvested history rows only; an unharvested year is absent, so the streak is undercounted by one, not fully reset (unless it is the most recent corn row). |
| C-05 early planting unpriced | Still open | `timing-curves.ts#calibratedPlantingYieldFactor` (:433-450) accumulates only `lateTiers`; `CALIBRATED_PLANTING_WINDOWS` (:334) has no early tier; `crop-completion.ts` uses the calibrated factor at :815-826. |
| C-06 heat-dome comment drift | **Resolved** | `HEAT_DOME_REQUIRED_HOT_DAYS` is now 5 (`events.ts` :536) and the arming is decoupled from per-crop flowering heat-kill (`agronomy.ts` :1858-1880; implementation register `FIX-HEAT-SPLIT`). No stale "35 C / five consecutive days for corn" comment remains at the audited site. |
| NEW-01 unharvested alert hardcodes the crop label | Still open | `observe-alerts.ts` :1093 still maps every non-pumpkin marker to `dry_bean`. |

---

## C-01 - Unharvested-corn carryover is never priced (High)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `field-history.ts#withPlantingHistoryQuality` (:685, no
  production caller), `#UNHARVESTED_HISTORY_MARKERS` (:710-714),
  `#unharvestedCarryoverFitnessFactor` (:766-798); `crop-completion.ts#applyPlantCompletion`
  (:758, fitness product at :819-831).
- **Caller chain:** plant order -> `applyPlantCompletion` ->
  `unharvestedCarryoverFitnessFactor(field.fieldHistory, crop.id, year)`; history
  rows are written only at harvest (`crop-completion-harvest.ts`).
- **Persisted before/after:** plant corn year 1, never harvest; year 2 planting has
  no corn row in history, so the fitness factor is exactly 1 and no marker alert
  exists.
- **Ledger/NAV effect:** next-season yield potential is not haircut; NAV of the new
  stand is overstated relative to the residue/pathogen reality.
- **Severity:** High.
- **Exact fix:** write a planting-history row when a stand is created (call
  `withPlantingHistoryQuality`) and make the marker generic for any crop with a
  yield-less prior row (or add `corn`/`corn_early`).
- **Positive regression:** plant, skip harvest, cross day 365, replant -> planting fitness <= 0.94 and the alert names corn.
- **Negative regression:** harvested corn -> no unharvested haircut (only the continuous-corn penalty).

## C-02 - Corn has no harvest-window gate (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `registry-work-order-harvest.ts` :324-360; warning at :627.
- **Caller chain:** `create_work_order operation=harvest` -> `createHarvestWorkOrder`
  (or `createZonedHarvestWorkOrder` at :262).
- **Persisted before/after:** a mature stand can be harvested after Nov 10 or in a later year; only the delay penalty (0.3%/day + shatter) prices it.
- **Ledger/NAV effect:** delayed harvest still pays, so neglect converts to a smaller but real sale.
- **Severity:** Medium.
- **Exact fix:** apply the dated-window gate to every `date_range` crop (same
  `OUTSIDE_HARVEST_WINDOW` code), including the zoned path, or explicitly price
  out-of-window harvest with a stronger delay penalty.
- **Positive regression:** booking corn harvest past Nov 10 returns `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest inside Sep 20-Nov 10 is accepted.

## C-03 - `terminate_crop` clears an unharvested stand at no cost (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `crop-completion.ts` `terminate_crop` (:1721-1734); zoned
  route `crop-zone-commit.ts` -> `abandonZone`.
- **Caller chain:** work order completion -> `applyCropWorkOrderCompletion`.
- **Persisted before/after:** `cropStand` removed, field left with no history marker
  and no disposal charge.
- **Ledger/NAV effect:** none - the standing biomass disappears.
- **Severity:** Medium.
- **Exact fix:** on termination of a mature/unharvested stand, write a history row
  and post a disposal/termination cost scaled to standing biomass.
- **Positive regression:** terminating a mature stand decreases cash and records a marker.
- **Negative regression:** terminating a failed stand charges nothing beyond the spent seed.

## C-04 - Continuous-corn penalty can be dodged by not harvesting (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `yield.ts#consecutiveCornSeasons` (:46-59),
  `#harvestedYield` (:75-86).
- **Caller chain:** harvest completion -> `harvestedYield(..., rotation)`.
- **Persisted before/after:** corn Y1 harvested, Y2 skipped, Y3 corn -> seasons 2 (5%) instead of the 10% a harvested Y2 would give; if the skipped year is the most recent corn row the streak is fully reset.
- **Ledger/NAV effect:** higher realized yield and lot value.
- **Severity:** Medium.
- **Exact fix:** count seasons from planting records (C-01 fix) rather than harvest-only rows.
- **Positive regression:** corn-corn-corn with one unharvested year yields the 10% third-year penalty.
- **Negative regression:** corn-soy-corn has no continuous-corn penalty.

## C-05 - Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `timing-curves.ts#calibratedPlantingYieldFactor` (:433-450),
  `CALIBRATED_PLANTING_WINDOWS` (:334); `crop-completion.ts` :815-826.
- **Caller chain:** plant completion -> calibrated factor (legacy slope skipped for calibrated crops).
- **Persisted before/after:** planting corn on warm soil well before Apr 20 yields the same factor as the optimum; only the 10 C soil gate can refuse.
- **Ledger/NAV effect:** no yield penalty for an early, frost-exposed planting.
- **Severity:** Medium.
- **Exact fix:** add an early tier to the calibrated window and apply it symmetrically in `calibratedPlantingYieldFactor`.
- **Positive regression:** plant corn in early April on warm soil -> factor < 1.
- **Negative regression:** plant Apr 20-May 5 -> factor exactly 1.

## NEW-01 - Unharvested alert hardcodes the marker-to-crop label (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `observe-alerts.ts` :1093.
- **Caller chain:** observation -> marker loop -> alert id/message.
- **Persisted before/after:** adding a corn marker would report it as `dry_bean`.
- **Ledger/NAV effect:** none; wrong observation.
- **Severity:** Low.
- **Exact fix:** reverse-look-up the crop id from the marker table (or return
  `{cropId, marker}` pairs).
- **Positive regression:** with a corn marker, the alert names corn.
- **Negative regression:** the pumpkin marker still names pumpkin.
