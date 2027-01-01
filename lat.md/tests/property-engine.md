---
lat:
  require-code-mention: true
---
# Engine property tests

Property tests for engine physics, lifecycle, determinism, and state invariants.

## agronomy and environment properties

Verifies agronomy and environment properties: drained fields never score worse than the same undrained field; worse tile condition and blowouts never increase drainage.

Covers [[tests/property/engine/agronomy-environment-depth.test.ts]] with 10 tests.

## C2 wiring properties

Verifies C2 wiring properties: storm blowout probabilities stay bounded and no lower than base risk; seedbed factor from depth and target population stays bounded.

Covers [[tests/property/engine/c2-wiring.test.ts]] with 4 tests.

## grain drying properties

Verifies grain drying properties: dry matter is conserved and drying never increases bushels.

Covers [[tests/property/engine/drying.test.ts]] with 1 test.

## effect stream fuzz harness

Verifies effect stream fuzz harness: generated streams either apply cleanly or reject without mutating input.

Covers [[tests/property/engine/effects-fuzz.test.ts]] with 1 test.

## harvest quality properties

Verifies harvest quality properties: drydown never adds moisture and respects its lower bound; moisture discounts never decrease as moisture increases.

Covers [[tests/property/engine/harvest.test.ts]] with 2 tests.

## ledger posting and report properties

Verifies ledger posting and report properties: every accepted posting stream balances and reconciles; period close clears income and expense balances into retained earnings.

Covers [[tests/property/engine/ledger.test.ts]] with 3 tests.

## seed-varied opening scenario pack (A2-03)

Verifies seed-varied opening scenario pack (A2-03): the canonical standard opening is byte-for-byte the fixed opening; each variant is deterministic, valid and distinct from the standard.

Covers [[tests/property/engine/opening-scenarios.test.ts]] with 4 tests.

## pass-distance physics reference tables

Verifies pass-distance physics reference tables: reference examples match area rate and time within 2%; passes are one-way and headland turns are added once per turn.

Covers [[tests/property/engine/pass-distance.test.ts]] with 3 tests.

## trafficability integration

Verifies trafficability integration: a non-trafficable field pauses work without progress and keeps the machine; the same order resumes and progresses once the field drains.

Covers [[tests/property/engine/pass-distance.test.ts]] with 2 tests.

## phenology properties

Verifies phenology properties: warmer days never accrue less GDD and crop stages never regress; valid daily quality inputs produce a bounded product.

Covers [[tests/property/engine/phenology.test.ts]] with 2 tests.

## seasonal and clock boundaries

Verifies seasonal and clock boundaries: clockAtTick agrees with iterative phase advancement for a full year; phase progression is monotonic and rolls day/year exactly once.

Covers [[tests/property/engine/seasonal-boundaries.test.ts]] with 5 tests.

## seed variation and bands

Verifies seed variation and bands: same seed reproduces identical state and different seeds diverge; weather paths differ by seed but stay inside the catalog climate band.

Covers [[tests/property/engine/seed-variation.test.ts]] with 2 tests.

## soil nutrient properties

Verifies soil nutrient properties: application, uptake, and losses conserve each tracked nutrient pool; nitrogen stress never increases as soil supply increases.

Covers [[tests/property/engine/soil.test.ts]] with 2 tests.

## soil water properties

Verifies soil water properties: water inputs, runoff, drainage, ET, and storage conserve water; more rain never increases water stress.

Covers [[tests/property/engine/soil.test.ts]] with 2 tests.

## per-model canonical round trips

Verifies per-model canonical round trips: every domain model survives raw canonical encode/decode and hashes stably across insertion order.

Covers [[tests/property/engine/state-canonical.test.ts]] with 1 test.

## catalog reference discipline

Verifies catalog reference discipline: opening state holds IDs and values but no catalog object references; an embedded catalog record is rejected.

Covers [[tests/property/engine/state-canonical.test.ts]] with 3 tests.

## transaction friction properties

Verifies transaction friction properties: every buy/sell round trip has a non-positive net result; a used machine can never be bought and resold for a gain.

Covers [[tests/property/engine/transaction-friction.test.ts]] with 3 tests.

## work-order lifecycle properties

Verifies work-order lifecycle properties: progress and distance stay consistent, and completion releases bindings; weather and operator pauses preserve only their specified bindings.

Covers [[tests/property/engine/work-orders.test.ts]] with 2 tests.
