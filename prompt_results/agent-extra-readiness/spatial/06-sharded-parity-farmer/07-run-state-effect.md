# Stage 7 — Run-state effect

Neither parity close mutates canonical run state. `[SOURCE][RUNTIME]`

## Source

`pool.ts#nightCloseSync:42-53` and `#nightCloseShardedInline:61-99` only read their `NightCloseInput` typed arrays and return a `NightCloseResult`; there is no `FarmState` parameter, no store write, and no notice/event emission. `recombineNightClose:102-119` is a pure reducer. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

`stateHash` of a seeded run was captured before and after `nightCloseSync` and `nightCloseShardedInline({shardCount:4})`; the digest was unchanged. A single `endPhase` does change state (separate live path via `agronomy.ts`), confirming the probe measures the right thing.

## What changed since the stale audit

The stale finding said "a metric that cannot change a decision". That is no longer accurate: `scripts/validity-gates.ts:308` includes `performanceParity.pass` in `harnessPass` and `:584` in `publishable`. A divergence now flips a publication decision even though no run state changes. `lat.md/validity.md:41` still says the opposite and is reported as F6 (docs are read-only here).

## Fix

None needed for state isolation — it is the correct design. Keep the closes pure; document the release-gate reach in the doc.
