# Step 3 — Extract in place (proposed only)

Step 3 of the extraction loop: define each constant in the module that owns
the rule, add a Purpose/Owner/Sync comment with units and
calibrated/provisional status, and reference it from every use. **Nothing in
this document was applied** — each block is the exact proposed edit for
`findings-and-fixes.md` to implement later.

## 3.1 F-01 — calendar-year literal → existing owner

Owner module: `src/farmbench/core/calendar.ts`. No new constant: keep
`DAYS_PER_CROP_YEAR = 365` (`:4`) as the sole definition. Proposed call-site
edits:

- `core/calendar.ts:127` `/ 365` → `/ DAYS_PER_CROP_YEAR`.
- `core/calendar.ts:136,183` `> 365` → `> DAYS_PER_CROP_YEAR`; `:137,185`
  error strings → template literals interpolating `DAYS_PER_CROP_YEAR`.
- `engine/weather.ts`: add
  `import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';` (already present
  at `:9`) and replace `:304,305,406,407,442,444,479,480,595,596,853,1137,1138,1240`.
- Engine/tools/runner/catalog sites listed in F-01: add the relative import and
  replace the literal; e.g. `runner/dispatcher-scripted.ts` and
  `tools/registry/machinery.ts` use `../../core/calendar.ts` as appropriate.
- Provenance label: "frozen — comparability; 365 days; owner core/calendar.ts"
  (already carried by the owner's comment at `:3`).

## 3.2 F-02 — tick-year literal and duplicate owner

- `engine/events.ts:135,253`: `1 / 1460` → `1 / TICKS_PER_CROP_YEAR`;
  add the import from `../core/calendar.ts`.
- `engine/input-market.ts:829,865`: `dueYearIndex * 1460 + (dueDay - 1) * 4`
  → `dueYearIndex * TICKS_PER_CROP_YEAR + (dueDay - 1) * PHASES_PER_DAY`;
  guard `:862` `> 365` → `> DAYS_PER_CROP_YEAR`.
- `runner/dispatcher-scripted.ts:46`: `years * 1460` →
  `years * TICKS_PER_CROP_YEAR`.
- `catalog/schemas.ts:550`: `maximum: 1460` → `maximum: TICKS_PER_CROP_YEAR`
  (verify `bun run cycles` stays clean; core is a leaf).
- `engine/spatial/grid-tick.ts:110`:
  `export const GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR;` with an enriched
  Purpose/Owner/Sync comment: "Purpose: spatial LOD tick-year alias. Owner:
  engine/spatial (local name) backed by core/calendar.ts. Sync: must equal
  TICKS_PER_CROP_YEAR; units ticks/year; frozen — comparability."

## 3.3 F-03 — absolute-day coordinates

- Replace the four zero-based re-derivations with
  `absoluteRunDay(yearIndex, day)`; add imports from `../core/calendar.ts`.
- Keep the one-based form, but at `engine/water-rights.ts:569-572` enrich
  `absoluteDay`'s comment: "Purpose: one-based absolute day for persisted
  burst deadlines. Owner: engine/water-rights.ts. Sync: deliberately NOT
  core/calendar.ts#absoluteRunDay (zero-based); uses DAYS_PER_CROP_YEAR=365."
  Replace its `365` with `DAYS_PER_CROP_YEAR`. Apply the same literal
  replacement + a short note at `workforce.ts:284,291,337,341` and
  `tools/registry/herd-work.ts:37`. Do not change `+ day` to `+ day - 1`.

## 3.4 F-04 — apiary mite thresholds (engine/bees.ts)

Proposed new constants near the existing threshold cluster (`:142-148`):

```ts
/** Mite load at which a hive takes a health debit each tick.
 * Purpose: gates the per-tick health debit in updateColony and the agent-facing
 * damage-gate message in apiaryAlerts. Owner: engine/bees.ts. Sync: provisional
 * (catalog apiary model, estimate/low); keep the alert text derived from this
 * value so the two cannot drift. Units: mite-load fraction 0..1. */
export const MITE_HEALTH_DEBIT_THRESHOLD = 0.5;

/** Varroa season factor at or above which a treatment alert is warranted.
 * Purpose: secondary trigger in apiaryAlerts. Owner: engine/bees.ts.
 * Sync: provisional; units 0..1 season factor. */
export const VARROA_SEASON_ALERT_FLOOR = 0.7;

/** Mite load that makes a treatment alert high severity.
 * Purpose: severity split in apiaryAlerts. Owner: engine/bees.ts.
 * Sync: provisional; units 0..1 mite-load fraction. */
export const MITE_ALERT_HIGH_SEVERITY_THRESHOLD = 0.4;
```

- `:300` `> 0.5` → `> MITE_HEALTH_DEBIT_THRESHOLD`; `:301-302` keep `-5`/`+1`.
- `:657` message → `` `... before the ${Math.round(MITE_HEALTH_DEBIT_THRESHOLD * 100)}% damage gate ...` ``.
- `:653` `0.25` → `WINTER_RISK_MITE_THRESHOLD` only if rule identity with
  `:148` is proven; otherwise add
  `export const MITE_TREATMENT_ALERT_THRESHOLD = 0.25;` with the same
  provisional Owner/Sync comment and use it at `:653`. `:658` `0.4` →
  `MITE_ALERT_HIGH_SEVERITY_THRESHOLD`; `:653` `0.7` →
  `VARROA_SEASON_ALERT_FLOOR`.

## 3.5 F-05 — credit-rating cutoffs (engine/credit.ts)

Proposed module-local frozen record replacing `:311-330` inline values:

```ts
/** Four-tier credit-rating cutoffs.
 * Purpose: drives the A/B/C rating returned by ratingFromSignals, which gates
 * credit products. Owner: engine/credit.ts. Sync: provisional published shape
 * (doc comment :305-310), NOT calibrated — keep distinct from
 * calibrated-finance.ts#CALIBRATED_LENDERS; units ratios / fractions; preserve
 * branch order. */
const CREDIT_RATING_CUTOFFS = Object.freeze({
  cDebtToNavMax: 0.65,
  cInterestCoverageMin: 1,
  cPaymentHistoryMin: 0.5,
  bDebtToNavMax: 0.45,
  bInterestCoverageMin: 1.5,
  bPaymentHistoryMin: 0.85,
  bLandEquityMin: 0.3,
});
```

Reference at `:319` (`cDebtToNavMax`, `cInterestCoverageMin`,
`cPaymentHistoryMin`) and `:323-326` (`b*` fields). Do not change any number
or the order of the `C` / `B` / `A` branches.

## 3.6 F-06 — frozen astronomy / physical constants

In `core/calendar.ts`, near `DAYLIGHT_LATITUDE_RADIANS` (`:23`):

```ts
/** Axial tilt used by the daylight model. Purpose: solar declination in
 * daylightHoursForRunDay. Owner: core/calendar.ts. Sync: frozen —
 * comparability; units degrees; keep 23.44 exactly. */
const AXIAL_TILT_DEGREES = 23.44;
/** Spring-equinox day offset in the declination sine. Owner: core/calendar.ts.
 * Sync: frozen; units days; keep 81 exactly. */
const SPRING_EQUINOX_DAY_OFFSET = 81;
const HOURS_PER_DAY = 24; // frozen; units hours
const DAYS_PER_WEEK = 7; // frozen; units days
const COSINE_CLAMP_MIN = -1;
const COSINE_CLAMP_MAX = 1;
```

Use at `:113` (week), `:126-131` (tilt, equinox, clamp, hours), and replace
`:127`'s `365` with `DAYS_PER_CROP_YEAR` (F-01). In `engine/weather.ts`, add
`CONVECTIVE_CELL_HALF_EXTENT_M = 10_000` (units metres, provisional spatial
envelope) and `MIN_CLEAR_SKY_SOLAR_MJ = 2` (units MJ/m²/day) and use at
`:281,283` and `:297`.

## 3.7 F-07 — lower-confidence threshold families

Extract only after per-value rule verification, in the owning module:
`engine/apiary-quality.ts` — storage heat/humidity loss caps (`30`, `0.5`,
`65`, `0.4`, `60` at `:221-232`), site wind (`4`, `0.12`) and frost (`2`,
`0.7`) at `:380-383`, proximity `0.5` at `:516`;
`engine/application-constraints.ts` — spray boom band `0.3`/`1.5` and
`0.4`/`1.0` m at `:874-875,911`, with fallback factors `0.5`/`0.9`.
Each proposed constant carries units, provisional status, and a Sync line; no
value is merged with a neighbouring named constant without proof.

## 3.8 Extraction discipline

- Keep the literal exactly once, at its owner definition.
- No arithmetic, branch, or unit change; every fix is value-preserving.
- Do not relocate a constant across an architecture boundary (e.g. do not
  move a tool threshold into `core/`, or an engine rule into `tools/`).
- Enrich, never delete, existing comments (`CONTRIBUTING.md`).
