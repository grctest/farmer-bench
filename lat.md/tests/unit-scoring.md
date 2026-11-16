---
lat:
  require-code-mention: true
---
# Scoring unit tests

Unit tests for NAV scoring and rankability rules.

## bankruptcy is authoritative for the terminal basis

Verifies bankruptcy is authoritative for the terminal basis: explicit completed outcome cannot select holding NAV when bankrupt; snapshot reports forced NAV with a forced basis when bankrupt.

Covers [[tests/unit/scoring/nav-basis.test.ts]] with 5 tests.

## yesterday filters are year-aware

Verifies yesterday filters are year-aware: last-year notices do not resurface as yesterday; paused orders match on day and year.

Covers [[tests/unit/scoring/observation-determinism.test.ts]] with 2 tests.

## ordering is code-unit based, not locale-sensitive

Verifies ordering is code-unit based, not locale-sensitive: mixed-case ids sort by UTF-16 code units.

Covers [[tests/unit/scoring/observation-determinism.test.ts]] with 1 test.
