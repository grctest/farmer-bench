# Stage 3 — Reading validity

**Lens audit stage** of the stale-observation-farmer operational loop. Verdict: PASS with one LOW end-of-year edge case..

## What works
- `orderImagery` (`imagery.ts` 144–204) derives `validUntilDay` from the ordered day plus the product revisit band (`Math.min(365, clock.day + profile.revisitDays)`, 200) and records `validUntilYearIndex`, values and confidence.
- Runtime probe: ordered day 1, `satellite_ndvi` (14-day revisit) -> `validUntilDay: 15`, `confidence: 0.808`, `daysToExpiryAtOrder: 14`, `freshAtOrder: true`.

## What is broken / missing for an AI agent
- The `Math.min(365, ...)` clamp can shorten validity for orders placed near year end (e.g. day 360 + 14 -> day 365 of the same year instead of day 9 next year), because `validUntilYearIndex` stays the ordered year. Not exercised by the seed 1 probe.

## How to fix
- Compute the expiry with `addInfoDays(infoDate(orderedYearIndex, orderedDay), revisitDays)` and store its `yearIndex` as `validUntilYearIndex`, removing the 365 clamp.

## Evidence
- source-verified: `engine/imagery.ts#orderImagery` (194–204), `engine/info-state.ts#addInfoDays`.
- runtime-probed: seed 1 order valid day 1 -> 15 as documented.

## Stage verdict
PASS with one LOW end-of-year edge case.
