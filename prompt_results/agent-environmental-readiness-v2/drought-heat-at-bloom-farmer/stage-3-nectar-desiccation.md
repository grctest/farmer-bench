# Stage 3 — Nectar desiccation (drought-heat-at-bloom farmer)

**Purpose.** Does a dry regime cut honey gain to near zero?

## What works

`createApiarySystem` computes `droughtSeverity` from an active `drought` event (0.8), a `drought` climate regime (0.6), or a 14-day dry streak (`min(0.7, dryStreakDays/30)`), else 0 (`bees.ts:913-923`). It passes that severity into `forageIndex` at both the daily tick (`:1095-1103`) and pollination settlement (`:1522-1530`). `forageIndex` multiplies by `droughtDesiccationFactor(severity)` (`apiary-quality.ts:395,102-105`), which reduces the flight/nectar score, and the score multiplies `nectarFlow`/`forageWeather` in `updateColony` (`bees.ts:330-343,1112-1128`). Observation advisories publish a 0.5 drought severity to `forageIndex` (`observe-views.ts:2083`). `source-verified` + `runtime-probed`.

## What is broken / missing

**OPEN F34-04 (MEDIUM) — desiccation floors well above zero.** `droughtDesiccationFactor` is `max(0.3, 1 - 0.7*severity)`. Runtime probe: severity 0.8 → 0.44, 0.6 → 0.58, 1.0 → 0.30. So even a maximal drought leaves ~30% of nectar flow; the prompt's "cut honey gain to near zero" expectation is not met. `runtime-probed`.

**OPEN F34-05 (MEDIUM) — advisory forage omits drought severity.** `manageBeesForage` (`registry-livestock-bees-actions.ts:1460-1541`) builds weather and passes `smokeIndex` into `forageIndex` (`:1512-1521`) but never passes `droughtSeverity`, even though `droughtSeverityForState` exists (`engine/water-rights.ts:294`) and the advisory `forageIndex` disagrees with the tick/settlement value under drought. `source-verified`.

## How to fix

- Calibrate the drought floor against `CALIBRATED_EXTREMES#severe_drought` (0.4–0.6 yield loss band): either lower the 0.30 floor or map regime severity to that band, and assert the intended minimum in a test.
- Add one shared `forageIndexForState(state, extra)` helper used by the tick, settlement and `manageBeesForage`, so drought (and smoke) cannot be omitted from any path.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Drought reaches honey gain but floors at 0.30/0.44, not near zero. Governing symbols re-verified in `src/`: `HEAT_DOME_REQUIRED_HOT_DAYS`, `DROUGHT_DEARTH_SEVERITY`, `WET_REGIME_PROBABILITY_MULTIPLIER`. Leading caveat: [High] the 35 C corn flowering-heat threshold is still above the audit seeds' peak tMax and drought desiccation floors at 0.30/0.44.
