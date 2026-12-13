# Determinism and ruleset-equivalence auditor

Source-only audit of the comparability contract: the same seed must replay
bit-identically under varied call patterns, and legacy `standard` semantics must
stay identical with or without realism code. These claims are what make
benchmark scores meaningful.

Fixed setup described by the prompt: seed 1, single shipped ruleset, 365-day
horizon. **Runtime: not re-probed.** No app, dispatcher probe, test suite, check
chain or live model provider was run; hashes and divergence were audited from
source and committed constants only.

## Verdict: Contract holds in the current single-mode design; 5 Low findings

Stream isolation and canonical hashing are structurally sound (stateless,
seed-addressed draws; locale-independent canonical JSON with a versioned domain
prefix). System-order divergence throws. Season seed sets are order-sensitive and
committed. But the prompt's ruleset-equivalence premise is stale: the
`standard` ruleset, `parseRulesetId`, `STANDARD_SPATIAL` and `REALISM_SPATIAL` no
longer exist, and legacy states stamped `standard` now fail verification. See
[findings-and-fixes.md](findings-and-fixes.md): 0 High, 0 Medium, 5 Low.

## Technical vs economic result

- **Technical:** determinism rests on `src/farmbench/core/rng.ts#uniform`
  (stateless BLAKE2b of seed/stream/day/phase/index) and
  `src/farmbench/core/canonical.ts#canonicalHash` (sorted UTF-16 keys, domain
  prefix). `src/farmbench/engine/tick.ts#runTick` is the single ordered choke
  point and `#assertSameSystemSet` throws on a divergent set.
- **Economic:** not applicable - this is a comparability audit, no score is
  claimed. The committed 24-tick golden canary pins early-run identity.

## Documents

- [stage-stream-isolation-and-hashing.md](stage-stream-isolation-and-hashing.md)
- [stage-ruleset-and-system-order.md](stage-ruleset-and-system-order.md)
- [stage-season-seeds-and-evidence.md](stage-season-seeds-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
