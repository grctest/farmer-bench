# Stage 2 - Power availability: does `powerAvailable` gate real operations?

## What the docs intend

`lat.md/land-water.md#Farm utilities`: `powerAvailable` treats grid supply or an automatic-transfer generator with fuel as available; an outage "stops automation until supply returns"; `POWER_LOAD_SHEDDING_MODE` is the single load-shedding policy.

## What the source does

`powerAvailable` (`power-system.ts:236-245`) returns true when there is no power seam or the grid is up; otherwise it requires a usable generator (`generatorUsable`, `power-system.ts:136`) whose infrastructure-adjusted kW covers `installedAutomationLoadKw` (`power-system.ts:159`).

Live callers (all read the same gate, no parallel rule):

- `automation.ts:208` - powered security cameras only.
- `automation.ts:525`, `:586`, `:655`, `:713`, `:767` - automation rule/asset execution; `:778` emits the `refuel_generator`/`buy_automation` notice.
- `automation.ts:599-605` - `IRRIGATION_POWER_UNAVAILABLE` notice when an irrigation timer cannot run.
- `farm-security.ts:207`, `:456`, `:490`, `:546` - powered security controls and alarm status.
- `herd-work.ts:597`, `:623` - powered herd automation.
- `scoring.ts:1235` via `uptimeConditionAdjustment` - stewardship/verification signal; an outage lowers the scored adjustment.
- `state/invariants-extra.ts:441` - invariant check.
- `tools/registry/operations.ts:860` - `report_grid_outage` returns `powerAvailable` after mutation.

## Gap found

Manual irrigation is **not** gated by the power seam. `applyIrrigateCompletion` (`water-rights.ts:1664+`) checks the burst pipe, permit and well, then posts electricity (`water-rights.ts:2017-2032`), with no `powerAvailable`/`gridUp` read anywhere in `water-rights.ts` or `tools/registry/water.ts` (grep for `power` in both files returns only the electricity tariff code). So during a grid outage an agent can still order and complete `irrigate_field`, and pay the electricity expense, while automated irrigation is paused. Whether that is intentional (diesel pump) is not documented; the docs say only automation stops, so this is a consistency gap rather than a proven bug. Tracked as finding F6 with a gating fix.

`POWER_LOAD_SHEDDING_MODE = 'skip_all'` (`power-system.ts:770`) matches the automation behavior. Runtime status: not re-probed.
