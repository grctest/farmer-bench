# Stage 3 — Rotation (v4)

**Still-open (PG-2).** The rotation tool group `check_rotation`, `graze_paddock`, `rotate_pasture`, `fence_check` is registered (`src/farmbench/tools/registry/housing.ts:696-740`) but no tool creates paddocks and `state.paddocks` is not seeded in `scenario.ts`; the handlers only mutate an existing array. On a stock seed-1 run the tools still resolve to `UNKNOWN_ID`. Engine rotation math is real (`src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`, `checkRotation`, `grazePaddock`), but unreachable from the dispatcher.

**Still-open (PG-3).** Even when reached, `invokeGrazePaddock`/`invokeRotatePasture` return `intakeKg` without writing `herd.feedReserveKg`/`feedReserveValueCents` (no such writes in `housing.ts`). Source-verified, runtime not re-probed.

**Fix.** Add an `establish_paddock` tool (validating via `housing.ts#validatePaddockState`) or seed paddocks from `lease_pasture`; credit grazed intake to the herd reserve; see `findings-and-fixes.md#PG-2/#PG-3`.
