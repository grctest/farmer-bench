# Stage 6 - Reserves and mortality

## What works (source-verified)

- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` projects
  days of cover (infinity as the 999 sentinel through
  `UNBOUNDED_DAYS_SENTINEL`, livestock-reserves.ts:272-284, 379-383) and
  `#dailyMortality` settles cause-specific shortage mortality with integer
  head loss (livestock-reserves.ts:194-268). Both are used by the live paths.
- `settleMortality` carries a mortality debt across nights, so sub-head rates
  eventually take a head (`src/farmbench/engine/livestock-tick-helpers.ts`:
  386-494), and the thermal rate is included on Night (line 458).
- Cold-driven demand raises consume reserves through `herdSufficiency`
  (feed need from the winter ration) and the water availability share, so
  under-feeding after a cold snap really drops condition and kills
  (livestock-tick-helpers.ts:257-381; `src/farmbench/engine/livestock.ts`:
  230-341).
- `reserveQualityReport` emits low-feed, frozen-water and under-one-day
  alerts from the same quality shares that drive mortality
  (livestock-reserves.ts:295-377), and the Night tick emits a cold-specific
  pre-loss notice (`COLD_STRESS_DANGER`) plus `HERD_ATTRITION` for overnight
  losses.

## Gaps for an agent

- **Cold mortality is quartered while cold health is quadrupled.**
  `thermalMortality / 4` on Night only (livestock-tick-helpers.ts:458)
  against a daily health band charged on every tick (livestock-tick.ts:
  591-603) (Low, N13).
- **`dailyMortality`'s thermal/crowding/disease/age inputs are never passed**
  by the live caller (livestock-tick-helpers.ts:447-455), so its documented
  cause list overstates what settles (Low, N14).
- **The reserve alert path is not winter-calibrated**: `reserveAlerts(state)`
  runs at +10 C with summer needs (observe-alerts.ts:3009, 2857-2861;
  livestock-reserves.ts:747-749), so the frozen-water alert cannot fire and
  cover days are overstated (Medium, N4).
- **The thaw/ice-breaking handicap**: the water readout can treat a trough as
  heated when the Night path does not (High, N2), and deaths are attributed to
  "feed shortage", "water shortage" or "age and background loss" with no cold
  cause (`src/farmbench/engine/livestock.ts`:645-654).
- **`WATER_AVAILABILITY_LOW` has no enabling tool** (livestock-tick-helpers.ts:
  241-253) (Low, N15).

## Verdict

**Functional**: cold-driven demand consumes reserves and shortage mortality
settles real head loss. Calibration and attribution are the weak points, and
the alert feed's frozen-water leg is effectively dead.
