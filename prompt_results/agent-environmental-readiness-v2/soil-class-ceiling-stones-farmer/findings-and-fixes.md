# Findings and fixes - soil class ceiling, stones, lime

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Zoned harvest bypasses the class yield ceiling

- Evidence: `src/farmbench/engine/crop-zones.ts#harvestZone` passes
  `soilClassMultiplier: 1` into settlement (lines 498 and 541), while the
  whole-field path applies `soilClassYieldMultiplier(field.soilClass)` in
  `src/farmbench/engine/crop-completion.ts` line 808. Zone rows already carry
  `soilClass: zone.soilClass ?? field.soilClass` (lines 1625/1637). Every
  opening field is zoned (`scenario.ts#buildOpeningStripZonesForField`).
- Impact: on the default farm the class ceiling is never applied to harvested
  yield, so A+ and C ground settle alike - the "ceiling no management can erase"
  is not actually enforced on the main path. (The prompt's note ranked this
  Medium; the default-zoned opening raises the impact.)
- Fix: replace the literal `1` with
  `soilClassYieldMultiplier(zone.soilClass ?? field.soilClass)` in both
  settlement rows, and add a unit test asserting a single-zone field settles
  identically through whole-field and zoned harvest.

## Medium

### M1. Class multiplier applied at one site while the grading factor passes `undefined`

- Evidence: `src/farmbench/engine/crop-completion-harvest.ts#...` line 918 calls
  `soilGradingQualityFactor({ soilClass: undefined, ... })` and the class is
  applied separately in `crop-completion.ts`. Two sites for one ceiling.
- Impact: exactly the kind of split that produced H1; a future caller can omit
  one half.
- Fix: pass `soilClass` into `soilGradingQualityFactor` at harvest and delete
  the separate multiplication in `crop-completion.ts`, so one helper owns the
  whole grading fold.

### M2. Grading components are not attributed in the observation

- Evidence: `observe-views.ts` line 3164 builds the grading factor, but the field readout does not itemise class/compaction/stone/lime shares (unlike the harvest explain block's other limiters).
- Fix: add a `soilGradingSplit` block (each factor and its loss share) to the field observation and the harvest explain view.

## Low

### L1. Within-horizon lime window is not labelled

- Evidence: `src/farmbench/engine/soil-grading.ts#limeStaleStatus` defaults to
  `LIME_STALE_DAYS_WITHIN_HORIZON` (548) instead of the published
  `LIME_STALE_DAYS` (1,095); `paybackBeyondHorizon` appears only for an explicit
  three-season request.
- Fix: include `windowDays` and `windowPolicy: 'within-horizon'|'published-3-season'`
  in the returned `LimeStaleness`.

### L2. Stone sensitivity is not published to the agent

- Evidence: `stoneDockageSensitivityForCrop` and `isStoneSensitiveCrop` are
  engine-owned; the crop guide does not expose them.
- Fix: add the sensitivity band and current stone load to `get_crop_guide` /
  `get_field_status`.

### L3. Compaction damage is effectively permanent within a run

- Evidence: agronomy relief is `* 0.999` per Night when WFPS is low (line
  ~1582), so relief is under 0.4 per year.
- Fix: none required mathematically; state it in the field readout so the agent
  treats a wet pass as a season-long cost.

## Checked and working

- `soilClassYieldMultiplier` is applied on the whole-field harvest path.
- `compactionUplift` runs on field operations and `compactionYieldFactor` prices
  up to -25% at harvest.
- `stoneDamageProbability`/`stoneBruiseDockagePct` produce real repair charges
  and grade dockage.
- `limeStaleStatus`/`limeStalenessYieldFactor` reach harvest yield; a fresh
  soil test clears the stamp.
