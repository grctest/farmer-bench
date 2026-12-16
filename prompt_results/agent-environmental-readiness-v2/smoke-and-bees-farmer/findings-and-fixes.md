# Findings and fixes - smoke and bees

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Honey storage age and smoke taint accrue four times per day

- Evidence: `src/farmbench/engine/bees.ts` line 1485 calls
  `settleApiaryWinterAndStorage` on every phase tick; in
  `src/farmbench/engine/bees-winter-storage.ts` only the deficit assessments are
  Night-gated (lines 56-57), while `advanceHoneyStorage` (storageDays + 1 per
  call) and the `smokeHoneyTaintRisk` addition run unconditionally. The prompt's
  caveat records the per-tick accrual.
- Impact: a calendar day of storage is charged as four, and smoke taint quadruples - a lot can be forced to processing grade in a quarter of the intended time.
- Fix: gate the storage/taint block on `night`, or pass an elapsed-days factor; add a test that four phases settle one day.

## Medium

### M1. In-field pollination ignores smoke (and drought)

- Evidence: `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  applies `forageWeatherFactor` (temperature/rain/wind) but no smoke index or
  drought factor, while the colony uses `forageIndex` with both. The prompt's
  caveat records this.
- Fix: pass the work-window smoke index and drought severity into the pollination path (or use `forageIndex` there).

### M2. `get_apiary_quality` shows taint without smoke index or window

- Evidence: the projection reports `smokeTaintPct` and grade, not the smoke index, work-window verdict or today's forage factor.
- Fix: publish `smokeIndex`, `workWindow` verdict and `forageIndex` per apiary in the observation.

### M3. Smoke index is a uniform draw rather than a smoke model

- Evidence: `workWindowForDay` draws `uniform(seed,'weather.ops',...)`; only an active event overrides.
- Fix: derive from drought regime, wind and fire events with a bounded seeded residual (shared across this prompt set).

## Low

### L1. Grain smoke damage has no honey analogue

- Evidence: `recordBinEntry` regrades grain lots `smoke_damaged`; honey uses taint percentage only.
- Fix: optionally stamp honey lots with a smoke-damage share for the disposal path.

### L2. Wildfire event does not scale the apiary smoke index

- Evidence: `WILDFIRE_SMOKE_INDEX` is fixed.
- Fix: scale by event severity.

## Checked and working

- `forageIndex` reads smoke and reduces forage, and the colony tick supplies the work-window or event index.
- Smoke taint accrues in storage and forces processing grade at 25%, with a real price cut.
- Wildfire smoke events fire, are visible, and raise the work-window index.
- Work-window smoke restrictions are computed, cached and enforced on outdoor orders.
