---
lat:
  require-code-mention: true
---
# Script unit tests

Unit tests for repository checks, release tooling, and maintenance scripts.

## calibration release report

Verifies calibration release report: adds every source-register row to the fail-closed claim set; blocks by default while keeping coverage and deviations visible.

Covers [[tests/unit/scripts/calibration-report.test.ts]] with 5 tests.

## golden update gate

Verifies golden update gate: does not require a flag when no golden fixture changed; requires every golden-changing commit to carry the trailer.

Covers [[tests/unit/scripts/check-golden-updates.test.ts]] with 4 tests.

## Plan 14 farming-year checklist audit

Verifies Plan 14 farming-year checklist audit: parses sectioned checklist items and rejects an empty/absent section; every checklist row has a registered tool path.

Covers [[tests/unit/scripts/checklist-audit.test.ts]] with 4 tests.

## Plan 19 evidence coverage

Verifies Plan 19 evidence coverage: maps every active reality with all eight evidence fields.

Covers [[tests/unit/scripts/realities-evidence.test.ts]] with 1 test.

## farming realities matrix

Verifies farming realities matrix: parses canonical rows and keeps specification status distinct; renders mapped evidence while leaving acceptance explicitly open.

Covers [[tests/unit/scripts/realities-matrix.test.ts]] with 4 tests.

## security and release checks

Verifies security and release checks: security audit has no high findings and covers the locked graph; release metadata and required quality scripts are consistent.

Covers [[tests/unit/scripts/security-release.test.ts]] with 5 tests.
