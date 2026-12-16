# Stage 3 - Nectar desiccation

## What works (source-verified)

- `forageIndex` accepts a `droughtSeverity` input and multiplies by `droughtDesiccationFactor(severity) = max(0, 1 - 1.25 * severity)`, so a severe drought can cut forage to zero on top of rain/wind/temperature.
- The colony tick passes a drought severity into `forageIndex` (`bees.ts` line 1300) and uses `DROUGHT_DEARTH_SEVERITY` to decide a forage-dearth state that costs colony health (`FORAGE_DEARTH_HEALTH_PER_TICK`).
- Drought also suppresses rain in the weather path, so dry days lower the rain score naturally.

## Gaps for an agent

- **The apiary's drought severity is a local ladder, not `droughtSeverityForState`.** `bees.ts` line 1123 derives it from `isEventActive('drought')` (a fixed ladder) rather than the shared state authority used by water rights and irrigation, so the bees and the crops can disagree about how severe the same drought is (Medium - the prompt's caveat).
- The severity input is not shown in the apiary readout (Low).

## Fix

Resolve `droughtSeverityForState(state, clock)` once and pass it to the apiary tick (and to the crop path), removing the local ladder.

## Verdict

**Functional**: a dry regime really cuts honey gain toward zero at high severity.
