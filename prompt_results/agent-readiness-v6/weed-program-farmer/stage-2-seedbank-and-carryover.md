# Stage 2: Seedbank and carryover — weed-program farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Night dynamics from `createAgronomySystem` into `advanceWeedSeedbank` and `decayHerbicideCarryover`; escape/control inputs, cover-crop effects, organic-matter decay, per-tick units and cross-year persistence.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No direct tool; night/settlement seam only | source-verified |
| Dispatcher validation | Not applicable | source-verified |
| Handler | `engine/agronomy.ts:979-993` calls soil helpers from the night field pass | source-verified |
| Engine mutation | `soil.ts#advanceWeedSeedbank` (1134) adds `0.06/0.01 * days` growth, subtracts `0.18` control and `0.05*days` cover; `#decayHerbicideCarryover` (1209) applies `(1 - daily)**days` with `daily=0.02+OM*0.006` capped at 0.5 | source-verified |
| Scheduler / Night caller | `days: 1 / AGRONOMY_TICKS_PER_DAY` passed by the live caller — correct per-tick normalization | source-verified |
| Persisted state / invariants | Both values bounded to [0,1] and written back to field state | source-verified |
| Observation / alert | `get_field_status` exposes current seedbank/carryover | source-verified |
| Ledger / NAV / scoring | Weed pressure reaches quality through `refinedRotationQualityFactor`/`fieldPestQuality` | source-verified |

## Positive path

An unmanaged stand accrues a small per-tick seedbank increment; control passes and cover crops reduce it; higher organic matter clears carryover faster.

## Negative / guard path

Values clamp to [0,1]; non-finite `days` throws a `RangeError` before any write.

## Exact source citations

- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`, `#projectWeedSeedbank`
- `src/farmbench/engine/agronomy.ts:979-993`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; per-tick unit normalization is explicit in the live caller.
