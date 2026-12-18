# Stage 7 — Comparability

**Agent question:** do two `--seed 1` years produce identical tick/phase traces under the ruleset?

## Documented contract (committed-artifact)

- `lat.md/architecture.md#Rulesets and comparability`: every run shares one pinned realism system
  set, one seed-addressed RNG and one leaderboard; `resolveRunConfig` always forces
  `rulesetId: 'realism_v1'`; `CANONICAL_SYSTEM_ORDER` fixes the set and `assertSameSystemSet` rejects
  additions/drops.
- `lat.md/simulation.md#Determinism`: draws addressed by seed, stream, day, phase and index; stateless
  `uniform`; canonical JSON/hashing for state identity.
- `lat.md/design-decisions.md#Determinism first` and `#Comparability contracts`: single-mode
  comparability; identical seed yields an identical `stateHash` chain.
- Root `README.md`: same seed produces the same farm byte for byte.

## Source evidence (source-verified)

- `src/farmbench/engine/run-config.ts#RunConfigSelection` has no ruleset or compounding switch;
  `#resolveRunConfig` stamps `rulesetId: 'realism_v1'`. `catalogSystemOptions(catalog, _rulesetId,
  _runConfig)` in `systems.ts` accepts a ruleset id but ignores it, and `createSession`/`endPhase`
  always pass the literal `'realism_v1'`.
- `src/farmbench/core/rng.ts#uniform` is stateless: seed + stream + day + phase + index fully
  determine a draw; `RNG_STREAMS` isolates domains; `#rngPhaseCoordinate` folds entity identity into
  the coordinate. `engine/system-seed.ts#systemSeed` threads the run seed into per-tick systems.
- `src/farmbench/engine/tick.ts#assertSameSystemSet` (lines 127–141) compares names exactly, so a
  missing or extra physics system throws before state changes; `validateSystemOrder` adds order/duplicate
  checks. `runner/dispatcher.ts#createSession` binds the exact expected set used on every tick.
- `src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection` (lines 134–149) is the documented
  no-op defensive guard (single ruleset → boards always pass); comparability is actually enforced by
  the single forced ruleset plus `runner/results.ts#buildLeaderboard` rejecting mixed seasons,
  duplicate run ids and provenance-identity mismatches.
- `src/farmbench/validity/evidence.ts` / `gates.ts` bind rules, scoring and seed-set hashes to the
  first model; a mismatch fails V1/V4 closed (see `lat.md/validity.md#Publication gates`).

## What works

- Statically, the clock trace is fully determined: seed-addressed draws, a single frozen ruleset, a
  single exact system set asserted every tick, and ordinal phase advancement. Two `--seed 1` years
  would produce identical tick/phase traces by construction. Nothing in the clock path reads host
  time or mutable global RNG state.

## What is broken or missing for an AI agent

- **No functional defect found.** The only limitation is evidential: **runtime behavior was not
  re-probed** (operator forbade tests and fixed-seed dispatcher probes), so the claim "two `--seed 1`
  runs match" rests on static contracts, not an executed digest comparison here. If runtime
  confirmation is required later, compare `engine/authorized-probe.ts#buildProbeDigest` across two
  dispatcher replays and `probeDigestsMatch`.
- Adjacent Info item **F6** (doc says twelve physics systems; canonical order exposes 13) is a
  comparability-documentation drift, not a behavior break.

## Verdict

**WORKING (static).** No comparability defect in source. Runtime not re-probed; no live model/provider
invoked.
