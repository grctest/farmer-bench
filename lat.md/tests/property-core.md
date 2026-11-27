---
lat:
  require-code-mention: true
---
# Core property tests

Property tests for money, units, RNG calibration, and core primitive invariants.

## money allocation properties

Verifies money allocation properties: allocations preserve the exact signed total for non-negative weights.

Covers [[tests/property/core/money.test.ts]] with 1 test.

[[src/farmbench/core/money.ts#allocateMoney]] uses largest-remainder apportionment with recipient-index tie-breaks over [[src/farmbench/core/money.ts#moneyFromCents]] inputs, so signed splits sum exactly to the original cents even when weights are lopsided. The fast-check range spans ±1e9 total cents and up to 20 weights, catching a rounding path that drifts by a cent — the failure that would desynchronize parallel shards and break score reconciliation. See [[core-primitives#Money and rounding]] and [[scoring#NAV and outcomes]].

## RNG statistical calibration

Verifies RNG statistical calibration: uniform coordinates are flat across all registered streams; continuous distributions match their analytic moments.

Covers [[tests/property/core/rng-calibration.test.ts]] with 5 tests.

[[src/farmbench/core/rng.ts#uniform]] must be flat across every entry in [[src/farmbench/core/rng.ts#RNG_STREAMS]] (1,000 draws per stream, mean within 0.035 of 0.5 and each of 10 histogram bins within 65 of 100), catching a stream that aliases another. The continuous and discrete families — [[src/farmbench/core/rng.ts#normal]], [[src/farmbench/core/rng.ts#logNormal]], [[src/farmbench/core/rng.ts#gamma]], [[src/farmbench/core/rng.ts#beta]], [[src/farmbench/core/rng.ts#bernoulli]], [[src/farmbench/core/rng.ts#poisson]] and [[src/farmbench/core/rng.ts#choice]] — are checked against analytic moments/frequencies over 6,000 samples, so a broken transform cannot bias weather or market draws. The correlation and cache tests guard that a seed-addressed draw is unchanged after 1,100 prefix-cache fills and that independent streams stay uncorrelated (|r| < 0.06), preventing cache eviction or stream bleed from shifting golden hashes. See [[core-primitives#Random draws and canonical hashing]] and [[testing#Determinism and parallelism]].

## unit conversion properties

Verifies unit conversion properties: area, volume, and mass conversions round-trip within binary64 tolerance.

Covers [[tests/property/core/units.test.ts]] with 1 test.

[[src/farmbench/core/units.ts#acresToSquareMetres]] / [[src/farmbench/core/units.ts#squareMetresToAcres]], [[src/farmbench/core/units.ts#usGallonsToLitres]] / [[src/farmbench/core/units.ts#litresToUsGallons]], and [[src/farmbench/core/units.ts#bushelsToKilograms]] / [[src/farmbench/core/units.ts#kilogramsToBushels]] must round-trip within binary64 tolerance (7 decimal places), and [[src/farmbench/core/units.ts#poundsToKilograms]] must use the exact 0.45359237 international pound. A broken inverse or a drifted constant would silently misprice grain and misstate area/volume across catalogs and ledgers. See [[core-primitives#Units]] and [[scoring#NAV and outcomes]].
