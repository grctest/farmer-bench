# Invariant 6 — Season seeds

**Verdict: GUARDED.** Replicate seeds derive deterministically from the committed base seed, seed sets are committed with a content fingerprint that excludes the timestamp, and mismatches/reorders throw.

## Intent (docs)

- `lat.md/season-workflows.md#Planning` — common seed sets and replicates keep models on the same farms; `SEASON_HORIZON_DAYS`, `planSeasonAttempts`, `effectiveSeedFor`, `assertCommonSeasonSeedSet`.
- `lat.md/season-workflows.md#Manifests and sealing` — attempt manifests content-hashed and sealed.
- `lat.md/scoring.md#Season orchestration` — every declared seed-by-model attempt run once in stable order.
- `lat.md/validity.md#Publication gates` — V1 fairness requires a shared committed seed set.
- `lat.md/engine-support.md#Scenario and seed commitment` — `commitSeasonSeed`/`verifySeasonSeed` hide seed until disclosure.

## Reality (source)

- `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` (`:8`) = `DAYS_PER_CROP_YEAR` (365).
- `#commitSeasonSeedSet` (`:61-75`) — fingerprint `canonicalHash({seasonId, seeds})` (`:73`); `committedAtIso` validated but deliberately **excluded** from the fingerprint, so a commitment is stable across processes/timestamps.
- `#planSeasonAttempts` (`:78-112`) — stable nesting `modelKey → seedIndex → runNumber` (`:95-110`); each `runId` is `season:model:seed:runNumber` (`:99`); `seed` is `effectiveSeedFor(baseSeed, runNumber)` (`:102`); `runCount` bounded 1..101 (`:87-93`).
- `#effectiveSeedFor` (`:118-124`) — run 1 returns the base seed unchanged (`:122`); later runs return `` `${baseSeed}:replicate:${runNumber}` `` (`:123`). Pure string derivation, no RNG.
- `#assertCommonSeasonSeedSet` (`:127-142`) — rejects different length, any different value, and any reorder with `Season attempts cannot reseed, reroll, or reorder a committed seed set.` (`:138-140`).
- `#seasonArchiveContentHash` (`:301`) and `src/farmbench/season/manifests.ts#attemptContentHash` bind attempt archives; `src/farmbench/validity/gates.ts#evaluateFairness` (`:249-290`) compares each model's `seedSetHash` to the commitment.
- `src/farmbench/validity/nightly-harness.ts#runNightlyHarness` (`:344`) computes `seedSetHash: canonicalHash({seeds, exploitSeeds})`.

## Runtime evidence

- Static derivation check: `effectiveSeedFor('1',1) === '1'`, `effectiveSeedFor('1',2) === '1:replicate:2'`, and so on — deterministic by construction (`:118-124`), exercised indirectly by `planSeasonAttempts`.
- `probe-evidence.ts` nightly smoke (`masterSeed:'1'`, 200 examples, 1 driver sample) reported `seedSetHash: a36b71223d7ddf65a294810b572b55941c14638d57ca51c82a40ebe693a1faff` and identical values across repeated generation of `generateHarnessSeeds('1',3)` → `harness-5063b7c-…`, `harness-628559ae-…`, `harness-6a8f8aae-…`.
- No direct negative probe of `assertCommonSeasonSeedSet` was run; the guard is a straightforward length/order/value comparison at `manager.ts:131-141` and is covered by unit tests (`lat.md/testing.md#Test specifications`).

## Caveats / limits

- `assertCommonSeasonSeedSet` protects the *committed set* from mutation; it does not itself verify that two processes derive the same replicate seeds — that rests on the pure `effectiveSeedFor` string rule and canonical hashing, both verified above.
- The commitment fingerprint uses `canonicalHash`, so it inherits the key-order/locale guarantees (see `canonical-hashing.md`) but also the `undefined`-rejection behavior.
- V1 fairness compares model evidence values supplied by callers; if no independent recomputation verifier is wired, a tampered commitment can pass (see `evidence.md`).

## Proposed fixes (prose only)

1. None required for the season logic. Optional: add a runtime probe to the nightly harness that calls `assertCommonSeasonSeedSet` with a deliberately reordered list and asserts it throws, alongside the existing derived-seed equality check.
2. Wire the independent `recomputeCommittedSeedSetHash` verifier into the published release path (see `evidence.md`) so a tampered seed commitment cannot pass V1.
