# Step 3 — Extract in place (proposed, not applied)

Per the ANALYSIS ONLY rule, none of the following was applied to source. Each
item names the owning module, the exact symbol, and a concrete before/after.
All values, formulas and branch order are preserved.

## 3.1 Route frozen horizon literals through the calendar owner

Owner: `src/farmbench/core/calendar.ts` (already enriched — do not duplicate).

```ts
// engine/compliance.ts:258 — before
clock.day > 365
// after (import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts')
clock.day > DAYS_PER_CROP_YEAR
```
```ts
// engine/timing-curves.ts:508-509 — before
if (!Number.isInteger(value) || value < 1 || value > 365)
  throw new RangeError(`${label} must be an integer day within 1-365`);
// after
if (!Number.isInteger(value) || value < 1 || value > DAYS_PER_CROP_YEAR)
  throw new RangeError(
    `${label} must be an integer day within 1-${DAYS_PER_CROP_YEAR}`);
```
Apply the same mechanical replacement at the other verified sites in
`step1-find-meaningful-literals.md`. Keep `engine/lease-engine.ts:164,170`
named domain constants intact; optionally express them via the owner only
after proving the lease term equals the crop-year horizon.

## 3.2 Tick and phase literals

```ts
// catalog/schemas.ts:550 — before
duration_ticks: Type.Integer({ minimum: 1, maximum: 1460 }),
// after
duration_ticks: Type.Integer({ minimum: 1, maximum: TICKS_PER_CROP_YEAR }),
```
```ts
// runner/dispatcher-scripted.ts:46 — before
const requestedSteps = years * 1460;
// after
const requestedSteps = years * TICKS_PER_CROP_YEAR;
```
```ts
// engine/livestock-cohorts.ts:121 — before
return yearIndex * 1_460 + (day - 1) * 4 + phaseIdx(phase);
// after
return yearIndex * TICKS_PER_CROP_YEAR + (day - 1) * PHASES_PER_DAY + phaseIdx(phase);
```
Also `engine/events.ts:335` (`durationDays * PHASES_PER_DAY`) and
`engine/bees.ts:716,831,1050,1057`, `engine/crop-zones.ts:1376` where the
`4` is the phase count (verify each is a phase conversion, not a different
multiplier, before changing). `GRID_TICKS_PER_YEAR` stays as the alias at
`grid-tick.ts:116`.

## 3.3 Absolute-day rule — two owners, do not merge

```ts
// zero-based callers (engine/compliance.ts:662-663) — before
plan.initialFiledAt.yearIndex * 365 + (plan.initialFiledAt.day - 1)
// after
absoluteRunDay(plan.initialFiledAt.yearIndex, plan.initialFiledAt.day)
```
```ts
// one-based caller (engine/water-rights.ts:569-572) — before
/** Absolute day used for persisted burst deadlines and activity checks. */
function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}
// after — keep + day, add Purpose/Owner/Sync
/**
 * One-based persisted-day ordinal for burst deadlines and activity checks.
 * Purpose: compares one-based deadlines stored on TermLoanState.
 * Owner: engine/water-rights.ts. Sync: NOT core absoluteRunDay (zero-based);
 * switching bases would shift every deadline by one day.
 */
function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * DAYS_PER_CROP_YEAR + day;
}
```
`farm-plan.ts:180` local `absoluteDay` gets the same treatment. Do **not**
convert one-based sites to `absoluteRunDay`.

## 3.4 Sprayer hard envelope — one owner, two distinct wind rules

```ts
// engine/application-constraints.ts — proposed table beside other published tables
/**
 * Hard physical sprayer setup envelope.
 * Purpose: shared by the setup-factor gate and sprayerSetupOutOfBounds.
 * Owner: engine/application-constraints.ts. Sync: psi / m / L per acre / kph;
 * provisional; both consumers must read this table.
 */
const SPRAYER_SETUP_HARD_BOUNDS = Object.freeze({
  pressurePsiMin: 15, pressurePsiMax: 120,
  boomHeightMinM: 0.3, boomHeightMaxM: 1.5,
  waterVolumeMinLPerAcre: 20, waterVolumeMaxLPerAcre: 400,
  travelSpeedMinKph: 2, travelSpeedMaxKph: 16,
  windMaxKphOutOfBounds: 40,
});
const SPRAYER_SETUP_SOFT_WIND_KPH = 25; // degradation rule, not merged
```
Replace `:867/:874/:881/:891/:898` and `:906/:910-911/:917/:924/:927`.
Keep returned factors `0.5`, `0.85`, `0.9`, `0.4` unchanged.

## 3.5 Apiary gates — enrich, do not scatter

`engine/bees-mite-constants.ts` (NCE-09) gets the full Purpose/Owner/Sync
comment (see `findings-and-fixes.md`). In `engine/bees.ts`, name the remaining
gates in place with provisional status:

```ts
const VARROA_SEASON_ALERT_FLOOR = 0.7;
const MITE_ALERT_HIGH_SEVERITY_THRESHOLD = 0.4;
const APIARY_HEALTH_ALERT_FLOOR_PCT = 50;
// :637, :642, :628 then reference these names.
```
Preserve `WINTER_RISK_MITE_THRESHOLD = 0.25` and `MITE_HEALTH_DEBIT_THRESHOLD =
0.5` as separate rules; do not re-inline the `0.5` percentage text — keep the
derived `${Math.round(MITE_HEALTH_DEBIT_THRESHOLD * 100)}%` message.

## 3.6 Apiary-quality and prose

`apiary-quality.ts:97,104,229-239`: extract each distinct provisional band into
a named constant with units and `estimate`/`low` status (e.g.
`HONEY_STORAGE_HEAT_LOSS_CAP_PCT`, `HONEY_STORAGE_HUMIDITY_LOSS_CAP_PCT`).
Do not merge heat/humidity/moisture caps. Re-verify the wind/frost bands in the
current file before extracting them (a targeted read was EIO-blocked).
`weather.ts:298` and `grid-tick.ts:115` comments should name the constants
instead of repeating `365`/`4`/`12`.
