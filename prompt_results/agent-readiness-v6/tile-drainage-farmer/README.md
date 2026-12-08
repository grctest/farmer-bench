# Tile-drainage farmer audit

Audit of the wet-field drainage seam: install tile, set controlled-drainage outlets, repair blowouts, and keep ditches, culverts, lanes and waterways serviceable so fields work sooner.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

Enhancement pass: 4 confirmed, 0 corrected, 0 invalidated, 0 new findings. The High NAV gap and the three Mediums all reproduce at their cited symbols.

- **Technical support:** `install_tile`, `manage_water_ops` outlet/block/unblock, `repair_tile`, drainage/infrastructure status and the Night drainage seam are registered and wired. Tile drainage removes real soil water, trafficability gain reaches field reopening, blowouts are seeded and can be repaired, and infrastructure failures derate drainage.
- **Economic result:** not viable on NAV as implemented. Tile installation and repair debit the `structures` ledger account, but `computeNav`'s structures bucket is built from structure/infrastructure/manure records, not that ledger account, so the capital spend does not add a corresponding NAV asset. The persona pays the full cost and loses it in NAV.

## Evidence setup

- Seed: **42**
- Ruleset: **current ruleset** (`realism_v1` per docs)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed**. No dispatcher probe was authorized.

## Document index

| File | Scope |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Field, drainage, water-ops and infrastructure status |
| [stage-2-installation.md](stage-2-installation.md) | `install_tile` |
| [stage-3-operation.md](stage-3-operation.md) | Outlet, block/unblock, soil-water path |
| [stage-4-failure.md](stage-4-failure.md) | Storm blowout, auto repair order, `repair_tile` |
| [stage-5-infrastructure.md](stage-5-infrastructure.md) | Ditch/culvert/lane/entrance assets |
| [stage-6-field-payoff.md](stage-6-field-payoff.md) | Trafficability, work windows, yield, erosion |
| [stage-7-profit.md](stage-7-profit.md) | Tiled vs neglected vs blocked vs repaired |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings and exact fixes |
| [verification.md](verification.md) | What was and was not verified |

## Current-note reconciliation

- `L-63-1` is resolved: status projects drainage fields from `field.drainage`.
- `TD-03` is resolved: `drainageNightEffects` has a live Night caller in `src/farmbench/engine/automation.ts:305`.
- `TD-01` is not reproduced as "validates caller design": current `install_tile` ignores `spacingM`, `depthM`, `drainageCoefficientMmPerDay` and related keys and always installs `DEFAULT_TILE_SYSTEM` (`src/farmbench/tools/registry/field-work.ts:1397-1406`). That is recorded as current behavior IC-63-4, not as the old defect. (The enhancement pass re-checked this: the prompt's TD-01 "resolved" note contradicts source.)
- `M-63-1` remains: storm blowout queues an unbound `construct` order carrying `repair_tile` effect data; the scheduler has no `repair_tile` activation alias. Direct `repair_tile` is the working recovery path.
