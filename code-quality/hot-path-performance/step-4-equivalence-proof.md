# Step 4 — Prove equivalence

The read-only rule means no optimized code was committed, so "after" has two meanings here:

1. **Repository after = repository before** — no file changed; all committed golden/reference/determinism checks still pass.
2. **Proposed variant after** — out-of-tree algorithm implementations compared value-by-value and digest-by-digest against the shipped functions on identical fixed-seed inputs.

A future implementation of F-01…F-07 must reproduce every digest and hash in this document at seed `1`.

## 4.1 Whole-run golden hashes (authoritative)

Out-of-tree probe loaded `tests/golden/noop-run.json`, regenerated a no-op run with `createRun({ seed: golden.seed })` and 1,460 `endPhase` calls, and compared every `snapshot(current).stateHash` against the committed shards.

```
catalogHashEq=true initialEq=true all1460Eq=true
selected hashes [0]=6b571aa36bf56d170bd378c06ecd0530bcc7060f8b102093ed85d3a039e5f229
              [729]=ebbe90a51a87c74895b63150c6eeb223d75903fb9fb9b6e3a39b6b56757fc9ed
              [1459]=fb18bfcc6b9bb1f64a9ec278f3c3166eb88cadce1671ee907aedf0d146a71da8
```

Independent confirmation: `bun test tests/golden` passes (`noop-run.test.ts` compares the full 1,460-hash array plus the final clock `{yearIndex:1, day:1, phase:'morning', ticks:1460}`).

## 4.2 Reference-year baseline (untouched)

```
$ bun run reference:check
Reference year verified (3 seeds, 1 fields, 12 scenarios).
exit=0
```

`scripts/check-reference-year.ts` recomputes every attempt's `finalHash`, `outcome`, profitability flag, opening/terminal NAV, harvested-lot count, and all 12 mechanic-scenario hashes against `docs/reference/scripted-year-baseline.json`. No artifact was regenerated.

## 4.3 Determinism and parallel parity

```
bun test tests/golden tests/unit/parallel-rollup-cache.test.ts \
         tests/unit/parallel-determinism.test.ts \
         tests/unit/parallel-no-clock.test.ts \
         tests/unit/parallel-pool-persistent.test.ts
17 pass, 0 fail, 93 expect() calls
```

This covers 0/1/2/4/8-worker Night-close parity, reference-vs-sharded checksums, LOD decisions, delta round-trips, rollup cache invalidation (a dirty bump forces exactly one recompute), and cache-hit values. The seed-1 synthetic Night-close checksum `1236.5729` was identical across two 1,460-tick benchmark runs and across the 40-tick runs (`33.8787`), confirming addressed-draw stability.

## 4.4 Canonical serialization / hashing equivalence

```
hashEq(initial): true
hashEq(ticked): true
stringEq(initial): true
commands hash equality: true
```

`canonicalHash` (uncached) and `canonicalHashCached` (incremental) produce the same digest for the opening and a ticked seed-1 state, and three sequential uncached hashes equal three cached hashes — the precondition for F-01.

## 4.5 RNG equivalence (proposed scratch-buffer + nested-prefix variant)

```
draws=50000 baselineFNV=f08db2bf proposedFNV=f08db2bf
identical=true   (every value compared with ===)
```

Coordinates: seed `1`, streams `markets`/`weather`, days `0..49`, phases `night`, indices `0..999`. All 79 `RNG_STREAMS` remain namespaced; `bernoulli`'s 50,322 accepted draws matched the equivalent `uniform` comparison exactly (H-6/F-07).

## 4.6 Observation and NAV equivalence

```
ticks=40 bases={"holding":40,"forced":0}
holdingEq=true forcedEq=true facadeNavEq=true
stateUnchanged=true observationsEqual=true
observation finance.navCents=21138106
observation digest=5e2abe038e97ad50e157b46cacf42c98bd0b5d51d5e4b4e28f4099463ce75a61
foldedDigestAfter40=3fe2aa356cc03e1d96eead96d4e08abfc1924bbc1f29d531f632c657a2237ccd
```

`holdingEq` = `terminalNavCents(s,'completed') === computeNav(s).total`; `forcedEq` = `terminalNavCents(s,'bankrupt') === forcedLiquidationNav(s)`; `facadeNavEq` = `navSnapshot(run).navCents ===` the basis-appropriate fold. The 40-tick folded digest binds each tick's canonical state hash plus NAV snapshot, giving a compact fingerprint a future implementation can reproduce.

## 4.7 Rollup cache equivalence

```
valueEq=true value=10.000000000
```

The nested-identity-key variant returned exactly the same cached zone mean as `cachedZoneMean` on the same `FieldGrid` fixture (200×200 cells, 100×100 zone). Because both call the same `zoneMean`, accumulation order is unchanged, and a future implementation must keep `tests/unit/parallel-rollup-cache.test.ts` green.

## 4.8 Equivalence checklist for implementers

- [ ] `bun test tests/golden` reproduces all 1,460 hashes including `[0]`, `[729]`, `[1459]` above.
- [ ] `bun run reference:check` reports 3 seeds / 12 scenarios verified with unchanged artifacts.
- [ ] `bun test tests/unit/rng-isolation.test.ts tests/unit/parallel-*.test.ts` passes.
- [ ] A seed-1 50,000-draw digest matches `f08db2bf` (or an equivalent recorded digest for the new coordinate set).
- [ ] `bun run bench:tick --ticks 1460 --seed 1` synthetic checksum matches `1236.5729`.
- [ ] `canonicalHash(x) === canonicalHashCached(x)` for every state hashed by changed code.
- [ ] No new concurrency, no change to `CANONICAL_SYSTEM_ORDER`, no new wall-clock input, no golden fixture or baseline regeneration.
