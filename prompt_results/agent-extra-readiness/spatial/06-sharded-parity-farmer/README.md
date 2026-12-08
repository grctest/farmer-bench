# Sharded-parity farmer audit

Lens: whether the reference/sharded Night-close parity harness actually compares two
implementations and publishes a trustworthy result.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed** (no dispatcher probe authorized; `bun test` and
the lat CLI were not run).

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged after re-verification).
The harness does run both implementations at shard counts
1, 2, 4 and 8, publishes per-count digests on the `grid_night_close` sample and feeds a
release gate. But it exercises only a one-layer synthetic input, and the live tick's parity
notice feeds a shape that does not match the kernel's contract.

### Enhancement pass

Re-verified against current source: 3 confirmed, 0 corrected, 0 invalidated, 2 new
(`NEW-01`, `NEW-02`, both Low). No severity changed; the verdict stands. Runtime not
re-probed (seed 42, current ruleset, "standard diversified farm", 365 days setup recorded,
no dispatcher probe authorized). See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Technical result

- `nightCloseSync` is the reference (`engine/spatial/parallel/pool.ts:47`); it calls
  `referenceNightClose` (`kernels.ts:60`).
- `nightCloseShardedInline` takes a caller shard count, plans shards, and recombines through
  one sorted merge (`pool.ts:66-104`, `:107`). It is **not** hard-coded to one shard.
- `runPerformanceProfile` compares the two at `NIGHT_CLOSE_PARITY_SHARD_COUNTS = [1,2,4,8]`
  with `Object.is`, records `parity`/`parities` on the `grid_night_close` sample, and
  `comparePerformanceProfile` fails the profile on any mismatch
  (`validity/performance.ts:210`, `:432-474`, `:629-637`).
- Neither close touches canonical run state; they are pure benchmark computations
  (`pool.ts` header; `lat.md/validity.md:59`).

## Economic result

No direct economic effect: parity is a release-gate input, not a farming decision. A false
parity pass could let a sharding regression through, but it does not change NAV by itself.

## Documents

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-reference-close.md](stage-02-reference-close.md)
- [stage-03-sharded-close.md](stage-03-sharded-close.md)
- [stage-04-single-shard.md](stage-04-single-shard.md)
- [stage-05-caller-trace.md](stage-05-caller-trace.md)
- [stage-06-cell-fingerprint.md](stage-06-cell-fingerprint.md)
- [stage-07-run-state-effect.md](stage-07-run-state-effect.md)
- [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
