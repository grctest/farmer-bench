# Findings and fixes — stale-observation-farmer

**Lens:** Can the agent distinguish fresh from stale readings before acting?
**Verdict:** PASS with one Low edge case.
**Finding count:** 1 open (1 Low)
Severity order: High > Medium > Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/observation probe, or both.

## F1 (Low) — Imagery expiry clamps at day 365 without rolling the year

`src/farmbench/engine/imagery.ts#orderImagery` (200–201) sets `validUntilDay: Math.min(365, clock.day + profile.revisitDays)` and `validUntilYearIndex: clock.yearIndex`. An order on day 360 with a 14-day revisit expires on day 365 of the same year (5 days) rather than day 9 of the next year, shortening the advertised usable window. The `--seed 1` order (day 1 -> valid 15) did not trigger this.

**Fix:** Use `addInfoDays(infoDate(orderedYearIndex, orderedDay), profile.revisitDays)` and store the resulting `yearIndex`/`day` in `validUntilYearIndex`/`validUntilDay`, removing the 365 clamp.

**Evidence:** source-verified (`engine/imagery.ts#orderImagery` vs `engine/info-state.ts#addInfoDays`); runtime-probed non-trigger on seed 1.

## Now-fixed items (verified against current source; stale findings removed)
- Stale finding "imagery alerts fire only after expiry" — resolved: `IMAGERY_EXPIRY_WARNING_DAYS = 2` pre-expiry warning observed on day 14 for a day-15 expiry (`imagery.ts` 83, 362–378).
- Stale finding "stale alert names no enabling tool" — resolved: `enablingTool: order_imagery` on every imagery alert (375), preserved in observation.
- Stale finding "noise model published without live sensor caller" — resolved: `sensorNoiseMultiplier` called by `orderImagery` (imagery.ts 170–175) and `order_scouting` (info-economy.ts 585–611), with confidence derived from the multiplier.
- Stale finding `infoNotExpired` boundary wrong — resolved: `<=` comparison (info-state.ts 289–292) keeps the record fresh through its expiry day; imagery alerts warn before that boundary.

## Re-run note
This document replaces the previous audit pack. Every previously claimed gap was re-checked against current `src/`; items resolved by recent changes are recorded above as **now-fixed** and are no longer counted as open findings.
