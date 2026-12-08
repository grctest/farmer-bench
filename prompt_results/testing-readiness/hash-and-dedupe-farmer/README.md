# The hash-and-dedupe farmer

Canonical-state audit of hashing, snapshot dedupe, archive-chain verification and observation caching in FarmBench. Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; all evidence below is source-verified or committed-artifact.

## Overall verdict

**Partially functional.**

The load-bearing paths are implemented correctly: `stateHash` hashes the current state with the uncached serializer, snapshot writes serialize once without the identity cache, and `(run_id, tick, state_hash)` rows are reused instead of duplicated. Archive and manifest verification re-derive hashes rather than trusting stored values. The gaps are documentation drift, a dead cached-hash API, an application-level (not DB-level) uniqueness guarantee, and an identity-keyed prompt-body cache that is outside the opt-in cache verification.

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged after enhancement pass).

## Technical vs economic result

- Technical: hash recompute and snapshot dedupe are effective; chain verification is effective; observation-cache isolation is partially effective.
- Economic: no score or NAV effect is introduced by this prompt. A stale hash would corrupt provenance/evidence, not the score formula; the audit found no live stale-hash path.

## Enhancement pass

Counts: confirmed 3 / corrected 1 / invalidated 0 / new 0. F-50-2 was corrected
for incomplete scope (`idx_day_log_dedup` shares the non-unique pattern);
F-50-1, F-50-3 and F-50-4 were confirmed against current source. Verdict
unchanged.

## Stage documents

- [stage-1-hash-recompute.md](stage-1-hash-recompute.md)
- [stage-2-snapshot-identity.md](stage-2-snapshot-identity.md)
- [stage-3-chain-validity.md](stage-3-chain-validity.md)
- [stage-4-cache-invalidation.md](stage-4-cache-invalidation.md)
- [stage-5-replay-determinism.md](stage-5-replay-determinism.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design references

- `lat.md/persistence.md#Canonical state and persistence`
- `lat.md/provenance-integrity.md#Canonical hashing`
- `lat.md/provenance-integrity.md#Snapshot integrity`
- `lat.md/runner-internals.md#Observation and result caching`
- `lat.md/persistence.md#Run store`
