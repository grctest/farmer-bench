# 01 — Orientation: does the agent see the canonical state hash before and after actions?

## Contract

`lat.md/provenance-integrity.md#Canonical hashing` says the engine facade hashes whole farm state with a domain-prefixed canonical digest, and `lat.md/provenance-integrity.md#Determinism and canonical shape` says tool envelopes disclose session metadata but never let it enter the canonical hash. The prompt asks whether the agent can observe the canonical state hash around actions.

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:5509`) builds the observation; it does **not** include a state hash itself.
- `src/farmbench/tools/registry/observe.ts#get_observation` (around `observe.ts:350`, hash at `:362`) spreads the observation and adds `stateHash: stateHash(state)` and `navBasis`.
- Every tool envelope gets `stateHash: snap.stateHash` from `snapshotCached` (`src/farmbench/runner/dispatcher.ts:687`), which calls `envelopeStateHash` → `stateHash` (`dispatcher.ts:682-684`).
- `stateHash` is `canonicalHash(state)` (`src/farmbench/engine/facade.ts:447-449`).
- The envelope also declares `stateHashBefore`/`navCentsBefore` (`dispatcher.ts:328-331`) for calls that leave state unchanged.

## Probe evidence (`runtime-probed`, seed 1)

- `createRun({ seed: '1' })`, `createSession`, `get_observation`:
  - `data.stateHash = 05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`
  - envelope `stateHash` equals the same value; equals `stateHash(run.state)` and `canonicalHash(run.state)`.
  - 520 tools exposed, including `get_observation` and `end_phase`.
  - observation data carries the decision fields (`finance`, `fields`, `workOrders`, `marketReport`, `cashCents`, `navBasis`).
- After `end_phase`: envelope hash is `2fd19c9d9f6c79207433e4acd3e55d9ffc3c2ab34e649bc6db46aedd7524109f`, equal to `stateHash(run.state)` and changed from before — the orientation hash tracks actions.
- Failed action `plant_field {}` → `VALIDATION_ERROR`; state hash unchanged, but `stateHashBefore` and `navCentsBefore` are **undefined** on the envelope (see findings F1).

## What works / what is broken

- **Works:** the current canonical hash is visible before and after actions on both `get_observation.data.stateHash` and every envelope, and it is the same digest the facade and manifest use.
- **Broken:** the pre-call witness is never emitted (`dispatcher.ts:1010` short-circuits because `invokeToolDispatch` already cached the envelope at `:1109`), so the agent cannot prove a refusal was a no-op from the response alone.
- **Trap:** the observation exposes the canonical family while replay frames use the raw SHA-256 family (see [04-replay-timeline.md](04-replay-timeline.md) and findings F4).

## Fix

Resolve F1 by deciding fresh-vs-replay with `wasCached` captured before dispatch and decorating afterwards; then `stateHashBefore === stateHash` on any unchanged-state call. Optionally add `stateHashFamily: 'canonical'` to the observation payload (F4).

