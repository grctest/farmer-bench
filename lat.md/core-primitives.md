# Core primitives

Typed identifiers, safe money math, unit conversion, calendar math, numerics, and error/fallback helpers underpin every module.

These primitives exist so simulation math stays exact and deterministic across platforms. See [[simulation#Determinism]] and [[catalog#Catalog bundle]].

Every primitive is chosen for cross-platform reproducibility: canonical JSON sorts keys by UTF-16 code units, money uses `bigint` intermediates for ratios and splits, and RNG draws are stateless functions of seed, stream, day, phase and index. That is why these helpers are shared by catalog validation, engine ticks, persistence and scoring instead of being duplicated per domain. See [[design-decisions#Design decisions#Determinism first]].

## Identifiers

Branded IDs encode entity type in the string prefix and parse back safely.

[[src/farmbench/core/ids.ts#ID_PREFIXES]] fixes the prefix table, and [[src/farmbench/core/ids.ts#createId]] plus [[src/farmbench/core/ids.ts#parseId]] create and validate typed IDs such as field, machine, worker, herd, and contract. [[src/farmbench/core/ids.ts#idSequence]] extracts monotonic ordering from generated IDs, and [[src/farmbench/core/ids.ts#uniqueNoticeId]] suffixes repeated notice bases so several notices emitted in one tick cannot collide at the uniqueness invariant.

[[src/farmbench/core/ids.ts#ID_PREFIXES]] fixes twelve run-local prefixes: `F`, `M`, `I`, `W`, `H`, `L`, `B`, `P`, `C`, `WO`, `POL` and `DOC`. [[src/farmbench/core/ids.ts#createId]] zero-pads the sequence to at least three digits, and [[src/farmbench/core/ids.ts#parseId]] rejects anything that is not the canonical `PREFIX-###` form before branding it, so a caller cannot smuggle a wrong-kind id past the compile-time brand. [[src/farmbench/core/ids.ts#nextSequenceNumber]] takes one past the highest existing sequence rather than `length + 1`, so culling an entity and replacing it cannot mint a duplicate on the next tick. [[src/farmbench/core/ids.ts#uniqueNoticeId]] suffixes repeated bases starting at `-2`.

## Money and rounding

Money is integer cents with explicit safe-integer and half-even helpers.

[[src/farmbench/core/money.ts#Money]] is the branded amount type, and [[src/farmbench/core/money.ts#moneyFromCents]] plus [[src/farmbench/core/money.ts#assertSafeInteger]] guard ranges. [[src/farmbench/core/money.ts#roundHalfEvenRatio]], [[src/farmbench/core/money.ts#applyRatioHalfEven]], and [[src/farmbench/core/money.ts#allocateMoney]] keep splits and prorations exact, while [[src/farmbench/core/money.ts#formatCents]] renders reports.

[[src/farmbench/core/money.ts#Money]] is a branded integer-cents value so physical quantities cannot be passed where cash is expected; [[src/farmbench/core/money.ts#assertSafeInteger]] rejects values outside the safe-integer range. [[src/farmbench/core/money.ts#roundHalfEvenRatio]] does ties-to-even on `bigint` intermediates, and [[src/farmbench/core/money.ts#allocateMoney]] uses largest remainder with recipient-index tie-breaks so splits sum exactly and parallel shards agree. [[src/farmbench/core/money.ts#formatCents]] also formats through `bigint`, never a float, keeping report strings stable. Negative totals are valid money; physical quantities must instead pass [[src/farmbench/core/money.ts#assertNonNegativeInteger]]. [[src/farmbench/core/money.ts#applyRatioHalfEven]] re-asserts the safe-integer range after rounding, so an overflowing proration fails loudly instead of wrapping into a wrong cash balance.

## Units

Imperial and metric conversions share one canonical table used by every domain module.

[[src/farmbench/core/units.ts#CANONICAL_UNITS]] names supported units, and [[src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS]] fixes crop bushel weights. Growth degree-days are canonical Celsius-days: [[src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY]] fixes the 1.8 scale used by [[src/farmbench/core/units.ts#celsiusDaysToFahrenheitDays]] and [[src/farmbench/core/units.ts#fahrenheitDaysToCelsiusDays]], which never add or subtract 32. [[src/farmbench/core/units.ts#bushelsToKilograms]], [[src/farmbench/core/units.ts#acresToHectares]], and [[src/farmbench/core/units.ts#toScaledInteger]] back the agronomy, market, and logistics conversions. The remaining conversions cover area ([[src/farmbench/core/units.ts#acresToSquareMetres]]), mass ([[src/farmbench/core/units.ts#kilogramsToBushels]], [[src/farmbench/core/units.ts#hundredweightsToKilograms]], [[src/farmbench/core/units.ts#shortTonsToKilograms]]), volume ([[src/farmbench/core/units.ts#litresToUsGallons]]), temperature ([[src/farmbench/core/units.ts#celsiusToFahrenheit]]), and scaled-integer decoding via [[src/farmbench/core/units.ts#fromScaledInteger]].

[[src/farmbench/core/units.ts#CANONICAL_UNITS]] is the spelling authority by dimension — area, mass, count, volume, temperature and GDD — shared by catalog schemas, tool arguments and ledger memos; adding a unit requires a matching converter pair. [[src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS]] fixes test weights: corn and sorghum 56 lb, soybeans and wheat 60, oats 32, barley 48, canola 50. [[src/farmbench/core/units.ts#bushelsToKilograms]] uses the international pound definition 0.45359237, and internal area is square metres with one acre exactly 4046.8564224 m². [[src/farmbench/core/units.ts#toScaledInteger]] and its inverse round-trip through safe integers with half-even rounding.

## Calendar

A crop year is 365 days of four phases, with seasonal and daylight helpers.

[[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]] and [[src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR]] fix the horizon, while [[src/farmbench/core/calendar.ts#absoluteRunDay]] and [[src/farmbench/core/calendar.ts#calendarDateFromRunDay]] convert coordinates. [[src/farmbench/core/calendar.ts#seasonForRunDay]] and [[src/farmbench/core/calendar.ts#daylightHoursForRunDay]] drive agronomic timing. The reverse conversions are [[src/farmbench/core/calendar.ts#runDayFromCalendarDate]] and [[src/farmbench/core/calendar.ts#runDayFromJanDayOfYear]] with [[src/farmbench/core/calendar.ts#janDayOfYearFromRunDay]], and [[src/farmbench/core/calendar.ts#weekdayForRunDay]] derives weekday from a run day.

The horizon is frozen at 365 days and 1,460 ticks (365 × [[src/farmbench/core/calendar.ts#PHASES_PER_DAY]] 4); changing either invalidates golden hashes. The crop year runs March–February with no leap day, so [[src/farmbench/core/calendar.ts#calendarDateFromRunDay]] and [[src/farmbench/core/calendar.ts#runDayFromCalendarDate]] are exact inverses, while [[src/farmbench/core/calendar.ts#janDayOfYearFromRunDay]] converts to the January basis that extension-service planting tables use and wraps cleanly across years. [[src/farmbench/core/calendar.ts#weekdayForRunDay]] derives a Monday-first weekday from a fixed origin without host `Date` arithmetic, and daylight assumes a fixed 42°N latitude and 23.44° axial tilt. [[src/farmbench/core/calendar.ts#absoluteRunDay]] is the single zero-based coordinate for cross-year horizons and sleep clamps, and validates that the caller's day is in 1..365 before converting.

## Numerics, errors, and fallbacks

Shared helpers keep sums stable, failures typed, and recoverable fallbacks visible.

[[src/farmbench/core/numerics.ts#roundHalfEven]] and [[src/farmbench/core/numerics.ts#compensatedSum]] avoid drift in long folds, with [[src/farmbench/core/numerics.ts#assertFiniteNumber]] rejecting non-finite input. [[src/farmbench/core/errors.ts#FarmBenchError]] and [[src/farmbench/core/errors.ts#HarnessError]] split domain rejections from harness faults, with stable text in [[src/farmbench/core/errors.ts#ERROR_MESSAGES]]; [[src/farmbench/core/fallback-warnings.ts#withFallbackWarnings]] records degraded paths instead of swallowing them. [[src/farmbench/core/first.ts#firstOrThrow]] turns missing-first-element bugs into named failures, and [[src/farmbench/core/money.ts#addSafeIntegers]] guards money addition.

[[src/farmbench/core/numerics.ts#compensatedSum]] uses Neumaier correction so long folds of small quantities do not drift, while [[src/farmbench/core/numerics.ts#assertFiniteNumber]] also normalizes `-0` to `0` so a sign flip cannot change a canonical hash. [[src/farmbench/core/errors.ts#ERROR_CODES]] is a closed vocabulary with one stable message each in [[src/farmbench/core/errors.ts#ERROR_MESSAGES]]; callers branch on `code`, never on message text. [[src/farmbench/core/fallback-warnings.ts#withFallbackWarnings]] scopes a warning sink through `AsyncLocalStorage`, and [[src/farmbench/core/fallback-warnings.ts#recordFallbackWarning]] is a no-op outside that scope, so a degraded path becomes evidence without changing behavior in unscoped callers. [[src/farmbench/core/first.ts#first]] returns `undefined` for an empty array while [[src/farmbench/core/first.ts#firstOrThrow]] throws a named `RangeError`, letting a caller state explicitly whether indexing is optional or required.

## Random draws and canonical hashing

Seeded distributions and canonical serialization are the basis of bit-identical replay and evidence hashing.

[[src/farmbench/core/rng.ts#bernoulli]], [[src/farmbench/core/rng.ts#gamma]], [[src/farmbench/core/rng.ts#logNormal]], and [[src/farmbench/core/rng.ts#poisson]] add distributions on top of the uniform stream, with [[src/farmbench/core/rng.ts#rngPhaseCoordinate]] addressing a draw by phase coordinate. For hashing, [[src/farmbench/core/canonical.ts#sha256HexUtf8]] digests canonical UTF-8, [[src/farmbench/core/canonical.ts#canonicalStringifyCached]] reuses serialization for hot paths, and [[src/farmbench/core/canonical.ts#CANONICAL_VERSION]] pins the serialization format.

[[src/farmbench/core/rng.ts#uniform]] is stateless: seed, one of the roughly eighty names in [[src/farmbench/core/rng.ts#RNG_STREAMS]], day, phase and index fully determine a draw, so adding a stochastic domain cannot shift existing streams. [[src/farmbench/core/rng.ts#rngPhaseCoordinate]] packs year, phase, entity type and entity id into a stable JSON coordinate; Poisson means are capped at 700 and gamma sampling at 10,000 attempts. [[src/farmbench/core/canonical.ts#canonicalHash]] prefixes the digest with `farmbench-canonical-json-v1\0` so a hash from another format version cannot be mistaken for this one, and rejects non-finite numbers, unsafe integers, circular references and non-plain objects before serializing. The cache in [[src/farmbench/core/canonical.ts#canonicalStringifyCached]] is keyed by object identity, so callers must keep cached objects immutable.
