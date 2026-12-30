# Baseline snapshot

## What the loop needs

At the start of a `seed 1` season the agent must be able to see every id set that the uniqueness invariant will later compare, so a recycled id after the pivot can be attributed.

## Probe (2026-12-29, seed 1, dispatcher session)

`createRun({ seed: '1' })` + `createSession` (opening clock: year 0, day 1, morning, ticks 0):

| Collection | Snapshot |
|---|---|
| field | `F-001` |
| machine | `utility_tractor_75`, `row_crop_tractor_150`, `planter_8row`, `combine_class7`, `grain_header_20ft`, `corn_header_8row`, `grain_truck_25t`, `sprayer_pull_60ft`, `chisel_plow_12ft`, `field_cultivator_15ft` |
| herd | `H-001` (layer, 60 head) |
| inventory lot | `L-001`, `L-002`, `L-003`, `L-004` |
| parcel | `home_place_40` |
| lease | `home_place_40` |
| structure | `barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence` |
| worker / work order / notice / event / obligation / scheduled | empty |
| apiary colony / policy | empty |

`stateUniquenessChecks(state)` returned 20 rows, all `unique: true`. `stateProbeAudit(state)` returned:
- `unbalanced` — `true` (1 posting balances)
- `post-close` — `true` (ledger period is open)
- `uniqueness` — `true` (`20 collections unique`)

`assertStateInvariants(state)` passed (no throw). `state.extendedSystems?.herdIdHighWater` is `undefined` at opening.

## What works

- The harness can read every id set directly off `FarmState` and call `stateUniquenessChecks` / `stateProbeAudit` / `assertStateInvariants` without a model provider.
- Baseline uniqueness holds for the full 20-collection sweep.

## What is broken / missing for an AI agent

- The snapshot exposes one cross-collection overlap (`home_place_40` in both parcel and lease), which the hub does not check — see [06-cross-collection-check.md](06-cross-collection-check.md).
- Opening machine ids are catalog equipment ids, not `M-###`; the first bought machine is minted `M-1` (not canonical `M-001`).

## Evidence class

`runtime-probed` (seed 1) + `source-verified` (`invariants.ts:1451-1512,1541-1559`).
