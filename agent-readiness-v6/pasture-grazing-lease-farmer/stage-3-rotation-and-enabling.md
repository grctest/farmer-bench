# Stage 3 — Rotation and enabling (pasture-grazing farmer)

## Stage verdict

**Not functional.** Field-level assignment works, but the paddock rotation tools cannot reach a paddock from a fresh run, and one of the two assignment paths skips the failed-asset and crop-stand guards.

## Scope

`assign_pasture`, `manage_pasture action=assign`, `check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water`; how a leased field becomes grazable, how paddocks are created, rest/residual/fence/water/capacity gates and aliases.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `assign_pasture`/`rotate_pasture`/`check_rotation`/`graze_paddock`/`fence_check`/`heat_paddock_water` M/A/E in `src/farmbench/tools/registry/housing.ts#housingToolEntries:696-756`; `manage_pasture` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified |
| Provider schema / aliases | `paddockId`/`paddock_id`, `to_paddock`, `fromPaddockId`/`from_paddock`, `fieldId`/`field_id` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `invokeAssignPasture` at `housing.ts:623-652`; `invokeRotatePasture`/`invokeGrazePaddock` at `housing.ts:366,514` | source-verified |
| Engine mutation | `src/farmbench/engine/grazing.ts#checkRotation`, `#grazePaddock`, `#restPaddockGrowth` are called through housing adapters; field assignment writes `pastureAcres`/`forageKgHa` | source-verified |
| Scheduler / Night caller | Parasite/growth recovery in Night tick via `src/farmbench/engine/grazing.ts` | source-verified |
| Persisted state / invariants | `state.paddocks` optional and not seeded; `src/farmbench/engine/housing.ts#validatePaddockState`; `assertStateInvariants` | source-verified |
| Observation | `check_rotation`/`graze_paddock` return `intakeKg`/`demandKg`; no paddock observation view | source-verified |
| Ledger / NAV / scoring | No direct posting in assignment; `src/farmbench/engine/scoring.ts#scoreFarmRun` reads field/herd state | source-verified |

## Positive path

On a run that already has paddocks, `rotate_pasture` moves a herd to a rested, fenced paddock within housing capacity; `manage_pasture action=assign` marks a crop-free field as pasture after checking failed fence/gate assets.

## Negative / guard path

No public `create_paddock`/`establish_paddock` tool exists and `state.paddocks` is absent from opening state, so all paddock tools return `UNKNOWN_ID`. `assign_pasture` accepts acres 0, sets a different default `forageKgHa` (1,200 vs 1,500), and does not check `energyUse`, `FIELD_HAS_CROP` or failed fence/gate assets that `manage_pasture action=assign` enforces.

## Citations

`src/farmbench/tools/registry/housing.ts#housingToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/engine/grazing.ts#checkRotation`, `src/farmbench/engine/grazing.ts#grazePaddock`, `src/farmbench/engine/grazing.ts#restPaddockGrowth`, `src/farmbench/engine/housing.ts#validatePaddockState`, `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds`, `src/farmbench/engine/state/types.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- PG-81-1 — High — no paddock creation/seeding path; add `establish_paddock` using `validatePaddockState`, or create paddocks from `lease_pasture`/`manage_pasture assign`, or seed a grazing opening.
- PG-81-3 — Medium — `assign_pasture` bypasses `failedInfrastructureKinds` and `FIELD_HAS_CROP` guards; route it through the `manage_pasture assign` validation or share one helper.
