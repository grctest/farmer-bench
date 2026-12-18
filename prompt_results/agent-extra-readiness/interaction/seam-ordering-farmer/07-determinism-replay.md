# Stage 7 — Determinism replay

**Question:** replay with the same fixed seed — does the ordering produce
identical results across runs, and is the one-tick lag stable?

**Verdict: yes, replay is stable — but determinism does not validate the
ordering semantics. The stale read is itself deterministic and therefore
invisible to replay-based tests. No runtime probe was run.**

## Design intent (lat.md, non-test docs)

- `lat.md/simulation.md#Determinism` — seed-addressed draws isolate domains;
  `uniform` is stateless and keyed by seed, stream, day, phase, index
  (simulation.md:25–31).
- `lat.md/design-decisions.md#Determinism first` — roughly eighty fixed RNG
  streams, no mutable generator, canonical hash sorting by UTF-16 code units
  (design-decisions.md:13–19).
- `lat.md/architecture.md#Rulesets and comparability` — one ruleset, one seed,
  one leaderboard (architecture.md:43–49).

## Source-verified trace

1. `src/farmbench/core/rng.ts#uniform` (99–107) delegates to `drawUniform`;
   `#prefixBytes` (150–156) frames `farmbench-rng-v2-blake2b-64` + seed +
   stream; `RNG_STREAMS` (8) fixes the domain names. No mutable generator state
   exists to leak between draws or replays.
2. `src/farmbench/engine/tick.ts#runTick` (83–120) is a deterministic fold:
   same input state + same systems array + same seed context → same output.
   `assertSameSystemSet` (127–141) and `validateSystemOrder` (144–163) pin the
   set and order before any draw.
3. `facade.ts#SYSTEM_SET_CACHE` (315–325) keys the assembled set by version +
   catalog hash + `assemblyOptionsDigest`, so replay reuses the identical
   ordered system array; there is no ruleset switch
   (`architecture.md#Rulesets and comparability`).
4. Committed evidence (read, not executed):
   `tests/unit/consequence-single-mode-determinism.test.ts` (37–46) asserts the
   same seed reproduces an identical `stateHash` chain and distinct seeds
   diverge; `tests/golden/canary-hashes.ts` pins a 24-tick seeded no-op hash
   chain; `docs/reference/scripted-year-baseline.json` records per-seed
   `finalHash` for a 365-day year.

## What works

- Same seed → byte-identical state/hash chain; ordering is one contributor to
  that determinism and is frozen by validation.
- The one-tick trafficability lag is also perfectly reproducible: the same
  seed produces the same lag on the same ticks, so there is no replay drift.

## What is broken / missing for an agent

- **F6 (Low):** determinism tests pin hashes, not the cross-system visibility
  property. Under the inverted order, replay passes exactly as it would under a
  corrected order (only the hash values would change). A reorder would be
  detected as a golden-canary drift, not as a correctness fix.
- The agent cannot use replay to confirm producer-before-consumer; the only
  "evidence" of ordering is equality of hashes, which is order-agnostic in the
  sense that both orderings are internally deterministic.

## Fix

See [F6 in findings-and-fixes.md](findings-and-fixes.md): add a synthetic
same-tick visibility assertion (agronomy flips trafficability, scheduler must
observe it in that tick), and pair any reorder with the golden-canary /
comparability update documented in F1.
