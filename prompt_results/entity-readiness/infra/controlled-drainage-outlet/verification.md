# Verification — controlled drainage outlet

## Fixed evidence setup

- Seed: **42**; ruleset **`realism_v1`** (the only ruleset); opening scenario **`standard`** diversified farm (`buildStartingState`); horizon **365 days** (`yearIndex 0`, days 1–365).
- Runtime: **not re-probed.** No `bun test`, no full check chain, no model provider, no dispatcher probe, no app run. No runtime success or failure is claimed.

## Evidence classes used

- **source-verified** — read from current `src/`.
- **committed-artifact** — `lat.md` design statements cited as documentation, not as current-behaviour proof.
- **runtime-probed** / **historical** — none.

## What was verified (source-verified)

- One `manage_water_ops` tool family carries `outlet`, `block`, `unblock` and `status`; there is no shadow outlet action, and the action enum is published.
- Outlet/block require an existing drainage record and a real field id, and accept no caller coefficient, rate or retention.
- `setDrainageOutlet` persists `outletControl` and `outletSetDay`; the block/unblock tool persists `outletBlocked` through `setOutletBlocked`.
- The coefficient authority applies blocked ×0.25 and controlled retention; the agronomy soil path applies the age-ramped retention to the water threshold; the changed soil water reaches `drainedWaterloggingFactor` (yield) and `isTrafficable` (work windows).
- Status and observation disclose mode, set day, blocked flag and retention; the opposite action is named.
- `assertDrainageState` runs in the invariant hub and bounds the tile design and several optional values.

## Defects established

- **CD-M1**: two retention vintages (ramped for soil/status, age-0 for the coefficient).
- **CD-L1**: `setDrainageBlocked` is a no-op on state.
- **CD-L2**: outlet fields are not invariant-validated.

See [findings-and-fixes.md](findings-and-fixes.md).

## What could not be verified

- Any runtime dispatcher path, a controlled-versus-free yield/work-window/leaching comparison, a 365-day run or a second-year run.
- Entity economics (outlet actions are free; the trade-off is unmeasured).
- Whether committed tests currently pass (not executed).

## Queries / commands used

`rg` was unavailable; the repository grep tool and `grep` were used over `src/` and `lat.md/`. Patterns:

- `setDrainageOutlet|setDrainageBlocked|controlledDrainageRetention|setOutletBlocked`
- `effectiveDrainageCoefficientMmPerDay|outletBlocked|outletControl|outletSetDay|outletControlFactor`
- `drainedWaterloggingFactor|drainageTrafficabilityGain|drainageRetentionFactor|tileDrainageForSoilWater`
- `assertDrainageState|trafficabilityGain`
- `outlet` in `src/farmbench/tools/registry/water.ts`

## Environment limitations

None: every workspace path was readable (no EIO).
