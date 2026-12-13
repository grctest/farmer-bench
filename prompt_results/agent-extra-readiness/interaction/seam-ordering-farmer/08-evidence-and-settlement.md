# Stage 8 - Evidence and settlement

Prompt stage 8: does a fixed-seed 365-day year produce observable evidence that
producers precede consumers, or is the ordering cosmetic?

## Is the ordering cosmetic?

**No - it is live, and it changes behaviour.** Evidence:

- The order is enforced on every tick (`tick.ts:144-163`) and the set is exact
  (`tick.ts:127-141`); the live session path supplies both
  (`dispatcher.ts:445-446`, `facade.ts:330-332`).
- Within one tick two consumers of the same producer see different vintages:
  scheduler reads the flag from the previous tick, machinery reads the fresh one
  (`scheduler/index.ts:965-968` vs `machinery-system.ts:1115`).
- The scheduler's gates demonstrably depend on the flag: with
  `trafficable: false` and no override, active work pauses and queued work
  holds - covered by unit tests that construct exactly that field state
  (`tests/unit/engine/scheduler-gate.test.ts:710-745`, `747-783`,
  `785-808`). Those tests prove the consumer reacts to the flag; they do not
  test who wrote it or when.

## Is the producer-before-consumer property observable?

Mostly **no**, today:

- Ordering is not recorded anywhere in state; there is no per-system trace.
- The only cross-system artifact is `field.trafficable`, and the observation
  stamp that claims to date it is the read clock, not the writer -
  `observe.ts:960-964` vs `3736-3737` (SO-02).
- The agent-visible symptom is indirect: an order that progresses in the tick a
  flood starts, or an order that stays paused one phase after drainage reopens.
  Notices appear only on the next tick's pause (`scheduler/index.ts:975-995`).

## Season-level evidence (not produced)

A 365-day fixed-seed run was **not** executed in this batch (runtime probes are
forbidden). The season-level evidence that a future run should collect:

1. Final `canonicalHash` and NAV for `--seed 1`, standard farm, twice - equal
   hashes confirm replay determinism.
2. A counterfactual `--seed 1` run with `agronomy` moved before `scheduler` -
   a differing hash confirms the order is outcome-relevant (it must differ if
   the inversion matters; it should be identical after a read-time fix).
3. Count of ticks where an order's `lastProgressTick` equals a flood event's
   `startTick` - expected > 0 today, 0 after the fix.
4. Fuel/wear ledger deltas and order pause/resume counts across the two runs -
   the bounded economic cost of the inversion.

## Settlement consequences

The inversion does not corrupt the ledger or double-post (the scheduler posts
real costs for real progress). Its settlement effect is indirect: fuel, wear,
machine condition and soil/compaction from a phase worked on ground agronomy had
already marked untrafficable, plus idle capacity when ground reopens. Under a
`trafficOverride` order those costs are deliberate and priced
(`machinery.ts:239`, `261`); under the inversion they are unpriced and
unannounced.

## Verdict

The ordering is real, not cosmetic, but the evidence an agent or auditor can
see is weak because the only stamp is mislabeled. The same-tick guarantee is
violated for `scheduler <- agronomy` and holds for the later consumers. Fix
SO-01 and SO-02 before claiming the seam is auditable end-to-end.
