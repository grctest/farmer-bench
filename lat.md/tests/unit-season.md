---
lat:
  require-code-mention: true
---
# Season unit tests

Unit tests for season orchestration, planning, manifests, progress, pilots, and reports.

## season robustness

Verifies season robustness: a harness exception is recorded once and never rejects the season; telemetry request IDs are unique across concurrent attempts.

Covers [[tests/unit/season/concurrency.test.ts]] with 3 tests.

## human baseline persistence and CLI capture

Verifies human baseline persistence and CLI capture: appends records, keeps them ordered and rejects relative data roots; captures a cohort attempt through the CLI and writes a separate report.

Covers [[tests/unit/season/human-baseline-cli.test.ts]] with 3 tests.

## human baseline and curriculum scenarios

Verifies human baseline and curriculum scenarios: ships separate curriculum scenarios for core farm tasks; auto-grades orientation and pricing scenarios.

Covers [[tests/unit/season/human-baseline.test.ts]] with 4 tests.

## season manager

Verifies season manager: commits a seed set and expands the declared matrix deterministically; moves attempts forward and refuses restarts or silent resumes.

Covers [[tests/unit/season/manager.test.ts]] with 4 tests.

## season manifest seal

Verifies season manifest seal: content hashes bind the scored core and detect tampering; bundles seal when every attempt carries a hash, else omit.

Covers [[tests/unit/season/manifest-seal.test.ts]] with 3 tests.

## season manifest auto-write

Verifies season manifest auto-write: orchestration persists the manifest when a data directory is provided; orchestration leaves the manifest alone without a data directory; invalid concurrency and day inputs are rejected.

Covers [[tests/unit/season/orchestration-manifest.test.ts]] with 5 tests.

## season orchestration and reporting

Verifies season orchestration and reporting: executes the declared matrix and persists manifests, leaderboard and costs; executed manifests carry content hashes that seal the bundle.

Covers [[tests/unit/season/orchestration-report.test.ts]] with 5 tests.

## pilot evaluation

Verifies pilot evaluation: median is a real attempt for the official odd N and variance is exact; stable shared-seed pilots recommend the official median policy; provider+modelKey grouping and duplicate rejection hold.

Covers [[tests/unit/season/pilot-evaluation.test.ts]] with 6 tests.

## pilot-report verifies archives by default

Verifies pilot-report verifies archives by default: rejects an unsealed bundle unless --no-verify-archives is passed and rejects combined strict/no-verify flags.

Covers [[tests/unit/season/pilot-report-cli.test.ts]] with 1 test.

## season progress journal

Verifies season progress journal: appends and reads ordered attempt events; missing journals read as empty.

Covers [[tests/unit/season/season-progress.test.ts]] with 2 tests.

## season resume

Verifies season resume: reuses completed attempts from the progress journal; a changed run config or a foreign, unsealed or cross-season manifest cannot resume.

Covers [[tests/unit/season/season-resume.test.ts]] with 2 tests.

## board-source

Verifies board source tagging: every row carries the board it was ranked on; a single-source board resolves to its source; a mixed official/neighbour view is refused with a reason.

Covers [[tests/unit/season/board-source.test.ts]] with 5 tests.
