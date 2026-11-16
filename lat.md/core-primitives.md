# Core primitives

Typed identifiers, safe money math, unit conversion, calendar math, numerics, and error/fallback helpers underpin every module.

These primitives exist so simulation math stays exact and deterministic across platforms. See [[simulation#Determinism]] and [[catalog#Catalog bundle]].

## Identifiers

Branded IDs encode entity type in the string prefix and parse back safely.

[[src/farmbench/core/ids.ts#ID_PREFIXES]] fixes the prefix table, and [[src/farmbench/core/ids.ts#createId]] plus [[src/farmbench/core/ids.ts#parseId]] create and validate typed IDs such as field, machine, worker, herd, and contract. [[src/farmbench/core/ids.ts#idSequence]] extracts monotonic ordering from generated IDs.

## Money and rounding

Money is integer cents with explicit safe-integer and half-even helpers.

[[src/farmbench/core/money.ts#Money]] is the branded amount type, and [[src/farmbench/core/money.ts#moneyFromCents]] plus [[src/farmbench/core/money.ts#assertSafeInteger]] guard ranges. [[src/farmbench/core/money.ts#roundHalfEvenRatio]], [[src/farmbench/core/money.ts#applyRatioHalfEven]], and [[src/farmbench/core/money.ts#allocateMoney]] keep splits and prorations exact, while [[src/farmbench/core/money.ts#formatCents]] renders reports.

## Units

Imperial and metric conversions share one canonical table used by every domain module.

[[src/farmbench/core/units.ts#CANONICAL_UNITS]] names supported units, and [[src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS]] fixes crop bushel weights. [[src/farmbench/core/units.ts#bushelsToKilograms]], [[src/farmbench/core/units.ts#acresToHectares]], and [[src/farmbench/core/units.ts#toScaledInteger]] back the agronomy, market, and logistics conversions.

## Calendar

A crop year is 365 days of four phases, with seasonal and daylight helpers.

[[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]] and [[src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR]] fix the horizon, while [[src/farmbench/core/calendar.ts#absoluteRunDay]] and [[src/farmbench/core/calendar.ts#calendarDateFromRunDay]] convert coordinates. [[src/farmbench/core/calendar.ts#seasonForRunDay]] and [[src/farmbench/core/calendar.ts#daylightHoursForRunDay]] drive agronomic timing.

## Numerics, errors, and fallbacks

Shared helpers keep sums stable, failures typed, and recoverable fallbacks visible.

[[src/farmbench/core/numerics.ts#roundHalfEven]] and [[src/farmbench/core/numerics.ts#compensatedSum]] avoid drift in long folds. [[src/farmbench/core/errors.ts#FarmBenchError]] and [[src/farmbench/core/errors.ts#HarnessError]] split domain rejections from harness faults, while [[src/farmbench/core/fallback-warnings.ts#withFallbackWarnings]] records degraded paths instead of swallowing them. [[src/farmbench/core/first.ts#firstOrThrow]] turns missing-first-element bugs into named failures.
