# 8. Evidence — is the 1460-tick count cosmetic?

**Verdict: PARTIAL (runtime-probed).**

## Contract / docs

`lat.md/runner-internals.md#Scripted dispatch` — no-op years request `years * 1460` steps; `lat.md/simulation.md#Determinism` — seed-addressed draws make replays bit-identical.

## Evidence

- **runtime-probed** — seed-1 dispatcher traces: `end_phase` ×3 advanced ticks 0→1→2→4 (day 1 → day 2 morning); `end_phase {wake_in_days:2}` advanced tick 0→8 (two full days); `farmbench smoke --seed 1` advanced four phases to day 2/morning with state hash `e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a`.
- **source-verified** — `TICKS_PER_CROP_YEAR = 1460`; `runDispatcherNoopYears` requests `years * 1460`; `canonicalHash` seeds prompt/state fingerprints.

## What works

Tick counts are real, observable through the clock, and consistent with the 1460-tick year; fixed-seed runs are reproducible in this environment.

## What is broken / missing

A full 365-day (1460-tick) trace was not captured here, so the end-to-end count is verified by constant + short traces rather than a complete season artifact. Comparability remains caller-opt-in (FC-01).

## Fix

Capture a `--seed 1` full-year trace in a bun-enabled environment and reconcile tick counts at all 1,460 boundaries; pin `expected` for the run.
