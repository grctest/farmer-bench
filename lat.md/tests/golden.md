---
lat:
  require-code-mention: true
---
# Golden test suite

Golden fixtures pin whole-run hashes and deterministic projections against drift.

## initial golden vectors

Verifies initial golden vectors: canonical JSON has a stable encoding; counter RNG has a stable vector.

Covers [[tests/golden/core.test.ts]] with 4 tests.

These pin the byte-level primitives every state hash depends on. [[src/farmbench/core/canonical.ts#canonicalStringify]] must emit `{"a":1,"b":2}` for `{b:2,a:1}` (keys sorted by UTF-16 code units), and [[src/farmbench/core/canonical.ts#canonicalHash]] must fold the `farmbench-canonical-json-v1` domain separator from [[src/farmbench/core/canonical.ts#CANONICAL_VERSION]] into its digest, so a hash produced under another canonical format can never be mistaken for this one. [[src/farmbench/core/rng.ts#uniform]] and [[src/farmbench/core/rng.ts#poisson]] must return the same seed-addressed draws, guarding the RNG stream isolation that keeps replay and catalog hashes stable. See [[core-primitives#Random draws and canonical hashing]] and [[testing#Golden runs]].

Future reference vectors are governed by the single frozen system set and seed pinning: [[src/farmbench/engine/facade.ts#createRun]] with a fixed seed and [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]] are the comparability authority, and [[src/farmbench/engine/tick.ts#assertSameSystemSet]] rejects a changed slot set before any hash is published. Per-seed chain equality is covered by [[tests/unit/consequence-single-mode-determinism.test.ts]].

## no-op crop-year replay

Verifies no-op crop-year replay: reproduces all 1,460 phase hashes.

Covers [[tests/golden/noop-run.test.ts]] with 1 test.

[[src/farmbench/engine/facade.ts#createRun]], [[src/farmbench/engine/facade.ts#endPhase]] and [[src/farmbench/engine/facade.ts#snapshot]] are advanced 1,460 times — four phases × 365 days, the [[src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR]] horizon — and every `stateHash` must match the committed shards. This is the whole-run identity gate: a physics, ordering, or RNG drift that shifts even one phase hash fails, as does a wrong catalog hash or a wrong initial state hash. The final clock is pinned to `yearIndex: 1, day: 1, phase: 'morning', ticks: 1_460`, so a bad year rollover or off-by-one tick is caught too. See [[simulation#Absolute day and horizons]] and [[testing#Golden runs]].
