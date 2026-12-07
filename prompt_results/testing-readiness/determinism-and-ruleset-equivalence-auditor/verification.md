# Verification (determinism and ruleset equivalence)

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**. No model provider invoked.

## What verified (source-verified)

- Stateless, seed-addressed RNG: `RNG_STREAMS` is a closed union and
  `uniform(seed, stream, day, phase, index)` reads no mutable state.
- Canonical hashing: versioned prefix and UTF-16 key ordering
  (`compareCodeUnits`), locale-independent.
- System order: sixteen fixed slots; `runTick` throws on unknown, duplicate
  or out-of-order systems and on an expected-set mismatch.
- Season seeds: deterministic expansion and a hard no-reseed guard.
- Validity harnesses (metamorphic, nightly, gates) exist and are wired to the
  evidence collector.
- Version/schema pins published in `version.ts`.

## What did not verify

- Bit-identical replay across processes/locales (needs a runtime probe).
- Metamorphic/nightly harness outputs against the published gates (not
  re-run).
- `standard` vs `realism_v1` equivalence - not possible: one ruleset exists
  (F-12-01).

## rg / grep queries used

- `parseRulesetId|STANDARD_SPATIAL|REALISM_SPATIAL|assertCommonSeasonSeedSet|effectiveSeedFor|planSeasonAttempts`.
- `export const RNG_STREAMS|export function uniform|export function rngPhaseCoordinate`.
- `export function canonicalHash|compareCodeUnits|farmbench-canonical`.
- `rulesetId|SPATIAL_DEFAULTS|resolveRunConfig|resolveSpatialConfig|resolveLivestockDetail`.
- `batch|rollback|callId` in `runner/dispatcher.ts`.
- `raw-call-id|rawCallIdKey`.
- `export function|export const` in `validity/metamorphic.ts`,
  `validity/nightly-harness.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all findings and matrix gates |
| committed-artifact | none |
| runtime-probed | none (not re-probed) |
| historical | none |

## Files read

`lat.md/architecture.md`, `lat.md/simulation.md`;
`core/rng.ts`, `core/canonical.ts`, `engine/run-config.ts`,
`engine/tick.ts`, `engine/systems.ts`, `season/manager.ts`,
`runner/dispatcher.ts`, `version.ts`, `validity/metamorphic.ts`,
`validity/nightly-harness.ts`; `README.md`.
