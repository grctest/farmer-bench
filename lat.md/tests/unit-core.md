---
lat:
  require-code-mention: true
---
# Core unit tests

Unit tests for core primitives: identifiers, money, units, calendar, numerics, errors, RNG, and canonicalization.

## fixed crop-year calendar

Verifies fixed crop-year calendar: maps every month to the frozen March-start run-day table; labels seasons and advances weekdays across crop-year boundaries.

Covers [[tests/unit/core/calendar.test.ts]] with 7 tests.

## canonicalStringify

Verifies canonicalStringify: sorts object keys and normalizes negative zero; hashes equivalent values with an explicit stable canonical version.

Covers [[tests/unit/core/canonical.test.ts]] with 10 tests.

## typed errors

Verifies typed errors: keeps protocol codes, hints, and causes available as fields; matches the complete initial error-code set in the protocol plan.

Covers [[tests/unit/core/errors.test.ts]] with 2 tests.

## harness fault evidence

Verifies harness fault evidence: normalizes thrown values and bounds the retained list.

Covers [[tests/unit/core/errors.test.ts]] with 2 tests.

## fallback warning scopes

Verifies that fallback warnings are scoped to the current attempt, no-op outside a scope, and isolated across nested and asynchronous scopes.

Covers [[tests/unit/core/fallback-warnings.test.ts]] with 3 tests.

## typed IDs

Verifies typed IDs: generates and parses stable IDs with at least three digits; rejects invalid prefixes, sequences, and non-canonical padding.

Covers [[tests/unit/core/ids.test.ts]] with 3 tests.

## money primitives

Verifies money primitives: rounds rational half ties to the even integer for positive and negative values; rounds scaled amounts without unsafe floating-point intermediates.

Covers [[tests/unit/core/money.test.ts]] with 6 tests.

## numeric helpers

Verifies numeric helpers: rounds exact half values to even and normalizes negative zero; compensates common binary64 summation loss.

Covers [[tests/unit/core/numerics.test.ts]] with 3 tests.

## counter RNG distributions

Verifies counter RNG distributions: matches pinned v2 distribution vectors; derives deterministic, parameter-validated samples from counters.

Covers [[tests/unit/core/rng-distributions.test.ts]] with 6 tests.

## counter-based RNG

Verifies counter-based RNG: is stable for the same coordinates and bounded in \[0, 1); isolates streams and coordinates.

Covers [[tests/unit/core/rng.test.ts]] with 8 tests.

## canonical unit conversions

Verifies canonical unit conversions: matches frozen area, liquid, mass, and crop bushel anchors; round-trips the supported display conversions.

Covers [[tests/unit/core/units.test.ts]] with 4 tests.

## canonical state invariants

Verifies canonical state invariants: state hashing follows in-place session mutation and canonical serialization keeps equivalent states identical.

Covers [[tests/unit/p0-canonical-persistence.test.ts]].
