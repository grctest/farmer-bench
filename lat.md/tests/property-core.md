---
lat:
  require-code-mention: true
---
# Core property tests

Property tests for money, units, RNG calibration, and core primitive invariants.

## money allocation properties

Verifies money allocation properties: allocations preserve the exact signed total for non-negative weights.

Covers [[tests/property/core/money.test.ts]] with 1 test.

## RNG statistical calibration

Verifies RNG statistical calibration: uniform coordinates are flat across all registered streams; continuous distributions match their analytic moments.

Covers [[tests/property/core/rng-calibration.test.ts]] with 5 tests.

## unit conversion properties

Verifies unit conversion properties: area, volume, and mass conversions round-trip within binary64 tolerance.

Covers [[tests/property/core/units.test.ts]] with 1 test.
