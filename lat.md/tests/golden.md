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

Verifies no-op crop-year replay: reproduces 24 sampled phase hashes across a full 1,460-tick year.

Covers [[tests/golden/noop-run.test.ts]] with 1 test.

[[src/farmbench/engine/facade.ts#createRun]], [[src/farmbench/engine/facade.ts#endPhase]] and [[src/farmbench/engine/facade.ts#snapshot]] are advanced 24 ticks and every `stateHash` is compared with the in-code canary in [[tests/golden/canary-hashes.ts]], which also pins the seed, catalog hash, initial state hash and final clock. The earlier 1,460-tick committed shards were removed because the realism grid makes a full-year replay impractically slow; long-horizon drift detection now rests on the nightly double-run, the property suites and the separate reference-year artifact rather than on this canary. See [[simulation#Absolute day and horizons]] and [[testing#Golden runs]].

## spatial flag neutrality

Verifies fixed-seed spatial flag neutrality: explicit default spatial selection and disabled grid/zone flags replay the implicit default across sampled phases.

Covers [[tests/golden/spatial-flag-neutrality.test.ts]] with 1 test.

Seed `1` is opened three ways through [[src/farmbench/engine/facade.ts#createRun]]: implicit defaults, an explicit override equal to [[src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS]], and an override attempting to disable `gridEnabled`/`zonesEnabled`. Every sampled `stateHash` from [[src/farmbench/engine/facade.ts#snapshot]] must match the implicit default, because [[src/farmbench/engine/run-config.ts#resolveSpatialConfig]] pins the single realism mode and stores only a supported `cellM`. The bounded sampled window is used because the realism grid makes a full 1,460-tick replay impractically slow; compare [[tests/unit/validity/ruleset-parity.test.ts]] for the accompanying validity gate.
