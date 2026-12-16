# Stage 3 — Rotation and enabling

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `assign_pasture`, `manage_pasture action=assign`, `check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check` and `heat_paddock_water` turn a leased field into grazable ground with exact aliases and gates?

## Trace

| Element | Value |
|---|---|
| Public tools | `assign_pasture` (`housing.ts:1320`), `manage_pasture` (`field-work.ts:1507`), `check_rotation` (`housing.ts:1142`), `rotate_pasture` (`housing.ts:1129`), `graze_paddock` (`housing.ts:1295`), `fence_check` (`housing.ts:1117`), `heat_paddock_water` (`housing.ts:1308`), `establish_paddock` (`housing.ts:1155`) |
| Engine | `src/farmbench/engine/grazing.ts#checkRotation` (512), `#grazePaddock` (256), `#restPaddockGrowth` (335), `#advancePaddocksNight` (388) |
| Gates | `PADDOCK_REST_DAYS_REQUIRED` 21, `RESIDUAL_MIN_CM` 8, fence/gate serviceability (`src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds`), water trough/heat, herd must stand in the paddock (`move_herd`/`rotate_pasture` set `HerdState.paddockId`; `graze_paddock` refuses a mismatch) |
| Weather | rotation and water-freeze gates read the seeded day's minimum through `weatherForStateRead`; caller `tMinC` is echoed as ignored |
| Bounds | one graze per herd per day; a bout is capped at seven days
| Persisted state | paddock state, herd paddock id, rest days, residual
| Ledger/NAV | graze consumes pasture; water heating costs
| Invariant | `validatePaddockState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
