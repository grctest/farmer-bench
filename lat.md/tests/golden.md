---
lat:
  require-code-mention: true
---
# Golden test suite

Golden fixtures pin whole-run hashes and deterministic projections against drift.

## initial golden vectors

Verifies initial golden vectors: canonical JSON has a stable encoding; counter RNG has a stable vector.

Covers [[tests/golden/core.test.ts]] with 4 tests.

## no-op crop-year replay

Verifies no-op crop-year replay: reproduces all 1,460 phase hashes.

Covers [[tests/golden/noop-run.test.ts]] with 1 test.
