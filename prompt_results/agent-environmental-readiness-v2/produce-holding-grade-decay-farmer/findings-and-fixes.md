# Findings and fixes - produce-holding grade-decay farmer

Ranked by severity. All findings are `source-verified`; no runtime probe was run. Summary:
Critical 0, High 0, Medium 3, Low 3.

---

## PRD-01 - Produce holding ignores the linked cooler and actual weather

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` produce
  branch (lines 1367-1412) reads only `quality.holdingTempC`/`holdingRhPct`; it never
  consults `structures` (contrast the flower branch at lines 1256 and 1279-1284, which
  prefers the linked cooler). The harvest overlay stamps the safe-band midpoint
  (`harvestQualityOverlay`, lines 1103-1107), and nothing derives holding temperature from
  `dailyWeather` or `weatherForStateRead`.
- **Why it matters:** a working cooler or a cool autumn night changes nothing; only a manual
  `hold_produce` reading does. The lens premise "cool, humid clamp preserves premium grade"
  is agent-input, not structure- or weather-driven.
- **Exact fix:** in the produce branch, resolve the linked structure by
  `lot.storageStructureId` and prefer its `holdingTempC`/`holdingRhPct` (same precedence as
  the flower branch), falling back to the lot record and then to the day's ambient weather
  from `weatherForStateRead`.
- **Positive regression:** a produce lot in a 4 C cooler decays strictly slower than the
  same lot with no cooler.
- **Negative regression:** lots with a manual reading above the cooler stay unchanged.

---

## PRD-02 - `protect_clamp` charges produce lots but changes no decay multiplier

- **Severity:** Medium
- **Evidence:** `protectClampPaid` (`src/farmbench/tools/registry/storage.ts`, lines
  283-345) accepts any lot with `storageQuality.storability` defined; produce lots are
  stamped `storability: 1` (`crop-quality.ts`, line 1101). It charges
  `PROTECT_CLAMP_COST_CENTS` and sets `clampCondition: 'protected'` through
  `protectClampLot` (lines 2493-2530). The produce Night branch never reads
  `clampCondition`; only the root branch does (lines 1443-1446).
- **Why it matters:** a paid action with zero effect on a produce lot is a cash sink and a
  misleading affordance. Produce also cannot enter a root cellar
  (`store_root_crop` requires `handling_class === 'root'`), so clamp condition is
  unreachable for the crops that use clamps.
- **Exact fix:** either read `clampCondition` in the produce branch (multiply `lossPct` by
  `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER[clampCondition]`) and allow produce in a clamp
  structure, or refuse `protect_clamp` for `handlingClass === 'produce'` with
  `NO_ROOT_QUALITY`.
- **Positive regression:** a protected produce clamp loses strictly less than a warm one.
- **Negative regression:** root-lot behavior is unchanged.

---

## PRD-03 - Consolidated observation has no produce holding row or projected grade

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/observe-views-slices.ts#grainStorageView` projects
  `grainStorageRiskReadout` for non-root, non-flower lots, which does not include produce
  holding hours, chilling share or projected grade. `hold_produce` returns a projection but
  is a write action. No produce row exists in `postharvestView` (that view covers graded
  finished goods with shelf life).
- **Why it matters:** the agent cannot see a produce lot's projected grade before deciding
  to sell, hold, cool or process; it has to mutate the holding record to get a number.
- **Exact fix:** add a read-only produce section to the storage observation with
  `holdingHours`, `holdingTempC`, `holdingRhPct`, `projectedLossPct`,
  `projectedGrade`, `chillingPct` and `daysToNextGrade`, computed with the same
  `produceHoldingLoss`; add a `manage_storage action=produce_status` read.
- **Positive regression:** the readout matches the next Night's persisted loss.
- **Negative regression:** non-produce lots are unchanged.

---

## PRD-04 - `chilled` grade is returned immediately below the safe band, even at zero hours

- **Severity:** Low
- **Evidence:** `produceHoldingLoss` (`src/farmbench/engine/crop-quality.ts`, line 800)
  returns `grade = chilled ? 'chilled' : ...`, where `chilled` depends only on temperature,
  while the chilling *share* is scaled by `timeFactor = min(1, hours/48)` (lines 765-773).
- **Why it matters:** a lot with one cold reading at hour 0 is graded `chilled` (0.25
  discount) with no injury time, so a brief cool-down can over-penalize the grade.
- **Exact fix:** gate the grade on the injury share, e.g.
  `chilled && chillingPct > 0 ? 'chilled' : ...`, or on `timeFactor > 0`.
- **Positive regression:** 0 hours below the band keeps the prior grade.
- **Negative regression:** a genuinely chilled lot still grades `chilled`.

---

## PRD-05 - No paired clamp/cool counterfactual lens

- **Severity:** Low
- **Evidence:** no runner lens fixes holding temperature or pairs a clamp arm with a warm
  arm; `hold_produce` overwrites the real record, so a "what if" cannot be persisted
  separately.
- **Why it matters:** the profit stage cannot be measured out of the box.
- **Exact fix:** add a two-arm produce lens on one seed (catalog midpoint vs cooler/warm
  reading) and publish the loss, grade and NAV delta.
- **Positive regression:** the cool arm reports a lower loss and higher NAV.
- **Negative regression:** default runs are bit-identical.

---

## PRD-06 - `hold_produce` projects zero loss before the first stored stamp

- **Severity:** Low
- **Evidence:** `holdingHours` is 0 when `storageQuality.storedYearIndex/storedDay` are
  absent (`src/farmbench/tools/registry/storage.ts`, hold_produce, lines ~3130-3140), so
  `produceHoldingLoss` returns `base = 0` and `timeFactor = 0` regardless of the real
  harvest date.
- **Why it matters:** the projection is silently optimistic for lots that never went
  through the harvest overlay.
- **Exact fix:** fall back to the lot's harvest date or `clock` day and report the assumed
  holding start in the response.
- **Positive regression:** a lot harvested 10 days ago projects a positive loss.
- **Negative regression:** lots with a stored stamp are unchanged.
