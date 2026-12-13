# The hash-and-dedupe farmer

Canonical-state audit of hashing, snapshot dedupe, archive-chain verification, observation caching and replay determinism in FarmBench. This is a test-readiness audit, not a production strategy: the scenario is an agent that mutates persisted state in place without committing, then re-commits identical state through normal phase ends.

Fixed setup for any future runtime probe (not executed): seed `1`, current ruleset `realism_v1`, standard opening scenario, 365-day horizon. **Runtime not re-probed**: no test suite, check chain, dispatcher probe, CLI run or model provider was executed; every statement below is source-verified or read from committed source.

## Overall verdict

**Partially functional.**

- Correct: `stateHash` and the snapshot writer hash current state with the uncached serializer; snapshot rows are reused on identical `(run_id, tick, state_hash)`; archive and manifest verification re-derive hashes instead of trusting stored values.
- Broken: the `replay --resume` equality check can never test replay determinism - it resumes at the newest snapshot while its target is that same snapshot, and it compares a domain-prefixed hash against a bare SHA-256. With `--until-day` it always reports `equal: false`.
- Partial: the canonical, NAV, dispatcher-snapshot and tool-name caches are re-verifiable under `FARMBENCH_VERIFY_CACHE=1`, but the two observation caches are identity-keyed and outside that verification.

Severity counts: Critical 0 / High 1 / Medium 1 / Low 5.

## Technical vs economic result

- Technical: hash recompute and commit dedupe are effective; chain verification is effective; replay verification and observation-cache verification are not.
- Economic: no finding changes NAV or the score formula. Hashes here are provenance/evidence, and the replay defect changes only a CLI exit status. No score effect is claimed.

## Stage documents

- [stage-1-hash-recompute.md](stage-1-hash-recompute.md) - recompute on mutation
- [stage-2-snapshot-identity.md](stage-2-snapshot-identity.md) - `(run_id, tick, state_hash)` identity
- [stage-3-chain-validity.md](stage-3-chain-validity.md) - archive and manifest chain
- [stage-4-cache-invalidation.md](stage-4-cache-invalidation.md) - observation/derived caches
- [stage-5-replay-determinism.md](stage-5-replay-determinism.md) - replay of a deduplicated run
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with symbol-level fixes
- [verification.md](verification.md) - what was and was not verified, and how

## Design references

- `lat.md/persistence.md#Canonical state and persistence`
- `lat.md/provenance-integrity.md#Canonical hashing`
- `lat.md/provenance-integrity.md#Snapshot integrity`
- `lat.md/provenance-integrity.md#Archive roots`
- `lat.md/runner-internals.md#Observation and result caching`
- `lat.md/persistence.md#Run store`
- `lat.md/persistence-formats.md#Snapshot storage module`
- `lat.md/persistence-formats.md#Migrations module`
