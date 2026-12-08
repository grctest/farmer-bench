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

## Enhancement pass

Re-verified every material source claim in the findings and stages:

- `RNG_STREAMS` closed union and stateless `uniform`/`rngPhaseCoordinate`:
  `core/rng.ts:7-86,96-120` - confirmed.
- Locale-independent hashing: `canonicalHash` `core/canonical.ts:56-64`,
  `compareCodeUnits` `:199-215` - confirmed.
- System order: `CANONICAL_SYSTEM_ORDER` `engine/tick.ts:33-50` (16 slots);
  `assertSameSystemSet` call `:94-96`, `validateSystemOrder` `:97,127-140` - confirmed.
- Single ruleset: `run-config.ts:89,210-241`; `RunConfigSelection` `:23-53`;
  `systems.ts:75-78`; `authorized-probe.ts:136-151` - confirmed.
- Season seeds: `season/manager.ts:118-182`; `season/cli.ts:161`;
  validity harnesses exist (`validity/metamorphic.ts:169,233,540`,
  `validity/nightly-harness.ts:100,230,422`, `validity/gates.ts:439,559`);
  `version.ts:4-8`; `SCORING_POLICY_HASH` `engine/scoring.ts:859` - confirmed.
- Batch rollback / write-only raw-callId cache: `dispatcher.ts:877-887,890-908,1655-1795`;
  `session-snapshot.ts:116-135` - confirmed.

What could not be verified: bit-identical replay across processes/locales and the
metamorphic/nightly gate outputs (no runtime probe authorized).

Queries used: reads of the files above plus `grep raw-call-id|rawCallIdKey|rememberRawCallId`
over `src/farmbench`, `grep ruleset` over `src/farmbench/cli`, and
`grep METAMORPHIC_RELATIONS|runMetamorphicSuite|assertMetamorphicCoverage`,
`grep generateHarnessSeeds|runRandomizedExamples|buildNightlyArtifact`,
`grep SCORING_POLICY_HASH`. Note: this environment's grep occasionally returned a false
"no files found" on a first pass; every negative result above was re-run before being
recorded as a stale reference.

Evidence-class summary: source-verified for all findings; no committed-artifact,
runtime-probed or historical claims. Runtime not re-probed (seed 42, current ruleset,
"standard diversified farm", 365 days if it had been run).
