# 07 — Determinism replay

**Stage:** replay with the same fixed seed and confirm ordering produces
identical results across runs.

**Status:** Pass — replay is bit-identical, including the (inverted) ordering
lag.

## Method

Two independent `createRun({ seed: '1' })` sessions were driven through the
real dispatcher (`end_phase`) and hashed after each tick with `canonicalHash`
(`src/farmbench/core/canonical.ts`). A second pair used the freeze injection so
the seam behaviour itself is replayed.

## Result

`probes/probe-03-determinism-replay.seed1.out`:

- Clean replay: after tick 1 both sessions hash
  `2fd19c9d9f6c79207433e4acd3e55d9ffc3c2ab34e649bc6db46aedd7524109f`; after
  tick 2 both hash `aeadc386eb9256923f05992f3d28420efca032a6a68e90b2b6edf760c98102be`.
  `hashesMatch: true`; clocks `0:1:afternoon`, `0:1:evening`.
- Seam-lag replay (freeze injected): both sessions record the scheduler seeing
  `[true, false]` on ticks 1 and 2 (`schedulerSequenceMatches: true`) and both
  hash `3a5e6cb8…` then `1e61da89…` (`hashesMatch: true`).

So the ordering defect is deterministic and reproducible, not flaky. A replay
with a different order cannot be run at all: `validateSystemOrder` rejects
`agronomy` before `scheduler` (`probe-01`).

## What works

- Seed-addressed draws, canonical hashing and the ordered tick produce
  byte-identical states across independent sessions.
- The seam lag is deterministic: it will always be exactly one tick.

## What is broken

- Determinism preserves the wrong order: a fixed seed replays the stale
  trafficability read identically, so the defect is reproducible rather than
  caught by replay.

## Fix

No determinism fix needed. After the producer split, add the probe-03 replay as
a regression guard that the scheduler-observed value now matches the value
written in the same tick.

