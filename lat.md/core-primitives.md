# Core primitives

Typed identifiers, safe money math, unit conversion, calendar math, numerics, and error/fallback helpers underpin every module.

These primitives exist so simulation math stays exact and deterministic across platforms. See [[simulation#Determinism]] and [[catalog#Catalog bundle]].

## Identifiers

Branded IDs encode entity type in the string prefix and parse back safely.

[[src/farmbench/core/ids.ts#ID_PREFIXES]] fixes the prefix table, and [[src/farmbench/core/ids.ts#createId]] plus [[src/farmbench/core/ids.ts#parseId]] create and validate typed IDs such as field, machine, worker, herd, and contract. [[src/farmbench/core/ids.ts#idSequence]] extracts monotonic ordering from generated IDs, and [[src/farmbench/core/ids.ts#uniqueNoticeId]] suffixes repeated notice bases so several notices emitted in one tick cannot collide at the uniqueness invariant.

## Money and rounding

Money is integer cents with explicit safe-integer and half-even helpers.

[[src/farmbench/core/money.ts#Money]] is the branded amount type, and [[src/farmbench/core/money.ts#moneyFromCents]] plus [[src/farmbench/core/money.ts#assertSafeInteger]] guard ranges. [[src/farmbench/core/money.ts#roundHalfEvenRatio]], [[src/farmbench/core/money.ts#applyRatioHalfEven]], and [[src/farmbench/core/money.ts#allocateMoney]] keep splits and prorations exact, while [[src/farmbench/core/money.ts#formatCents]] renders reports.

## Units

Imperial and metric conversions share one canonical table used by every domain module.

[[src/farmbench/core/units.ts#CANONICAL_UNITS]] names supported units, and [[src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS]] fixes crop bushel weights. Growth degree-days are canonical Celsius-days: [[src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY]] fixes the 1.8 scale used by [[src/farmbench/core/units.ts#celsiusDaysToFahrenheitDays]] and [[src/farmbench/core/units.ts#fahrenheitDaysToCelsiusDays]], which never add or subtract 32. [[src/farmbench/core/units.ts#bushelsToKilograms]], [[src/farmbench/core/units.ts#acresToHectares]], and [[src/farmbench/core/units.ts#toScaledInteger]] back the agronomy, market, and logistics conversions. The remaining conversions cover area ([[src/farmbench/core/units.ts#acresToSquareMetres]]), mass ([[src/farmbench/core/units.ts#kilogramsToBushels]], [[src/farmbench/core/units.ts#hundredweightsToKilograms]], [[src/farmbench/core/units.ts#shortTonsToKilograms]]), volume ([[src/farmbench/core/units.ts#litresToUsGallons]]), temperature ([[src/farmbench/core/units.ts#celsiusToFahrenheit]]), and scaled-integer decoding via [[src/farmbench/core/units.ts#fromScaledInteger]].

## Calendar

A crop year is 365 days of four phases, with seasonal and daylight helpers.

[[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]] and [[src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR]] fix the horizon, while [[src/farmbench/core/calendar.ts#absoluteRunDay]] and [[src/farmbench/core/calendar.ts#calendarDateFromRunDay]] convert coordinates. [[src/farmbench/core/calendar.ts#seasonForRunDay]] and [[src/farmbench/core/calendar.ts#daylightHoursForRunDay]] drive agronomic timing. The reverse conversions are [[src/farmbench/core/calendar.ts#runDayFromCalendarDate]] and [[src/farmbench/core/calendar.ts#runDayFromJanDayOfYear]] with [[src/farmbench/core/calendar.ts#janDayOfYearFromRunDay]], and [[src/farmbench/core/calendar.ts#weekdayForRunDay]] derives weekday from a run day.

## Numerics, errors, and fallbacks

Shared helpers keep sums stable, failures typed, and recoverable fallbacks visible.

[[src/farmbench/core/numerics.ts#roundHalfEven]] and [[src/farmbench/core/numerics.ts#compensatedSum]] avoid drift in long folds, with [[src/farmbench/core/numerics.ts#assertFiniteNumber]] rejecting non-finite input. [[src/farmbench/core/errors.ts#FarmBenchError]] and [[src/farmbench/core/errors.ts#HarnessError]] split domain rejections from harness faults, with stable text in [[src/farmbench/core/errors.ts#ERROR_MESSAGES]]; [[src/farmbench/core/fallback-warnings.ts#withFallbackWarnings]] records degraded paths instead of swallowing them. [[src/farmbench/core/first.ts#firstOrThrow]] turns missing-first-element bugs into named failures, and [[src/farmbench/core/money.ts#addSafeIntegers]] guards money addition.

## Random draws and canonical hashing

Seeded distributions and canonical serialization are the basis of bit-identical replay and evidence hashing.

[[src/farmbench/core/rng.ts#bernoulli]], [[src/farmbench/core/rng.ts#gamma]], [[src/farmbench/core/rng.ts#logNormal]], and [[src/farmbench/core/rng.ts#poisson]] add distributions on top of the uniform stream, with [[src/farmbench/core/rng.ts#rngPhaseCoordinate]] addressing a draw by phase coordinate. For hashing, [[src/farmbench/core/canonical.ts#sha256HexUtf8]] digests canonical UTF-8, [[src/farmbench/core/canonical.ts#canonicalStringifyCached]] reuses serialization for hot paths, and [[src/farmbench/core/canonical.ts#CANONICAL_VERSION]] pins the serialization format.
