# Stage 2 -- Wait-or-go

Compare `plant_field`/`harvest_field` (`*`), `spray_field` (`M/A/E`), `start_work_order`
(`M/A/E`): default refusal/pause, `trafficOverride:true`, extra mud wear/fuel, resume.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | tools registered in `fieldWorkToolEntries`/`schedulerToolEntries` |
| Reachable | pass | phase-gated mutations |
| Executed | pass | each handler checks its own gate |
| Effective | partial | gates disagree: plant checks cached+live; harvest/scheduler check cached only |
| Observable/recoverable | pass | `FIELD_NOT_TRAFFICABLE` with reason; `activate_work_order`/resume |
| Settled/durable | pass | override wear/fuel posted (`machinery.ts:214`, `:236`) |
| Repeatable/economical | not verified | no run |

## Trace

- Plant: refuses unless **both** `field.trafficable` and live
  `soilTrafficabilityReason(field.soil) === 'trafficable'`, or `trafficOverride`
  (`registry-work-order-planting.ts:797`-`:806`).
- Harvest: refuses on `!field.trafficable && !trafficOverride` only
  (`registry-work-order-harvest.ts:302`, `:689`).
- Scheduler dispatch: uses cached `field.trafficable` (`scheduler/index.ts:613`, `:893`,
  `:1156`, `:1626`, `:1706`).
- Cached writer: agronomy Night pass sets `trafficable` from live soil **plus**
  tile-reopen, flood and `trafficOverride` (`agronomy.ts:1412`-`:1416`, `:1506`).
- Override cost: `FORCED_WORK_WEAR_MULTIPLIER` / `FORCED_WORK_FUEL_UPLIFT`
  (`machinery.ts:186`-`:188`, applied `:214`, `:236`).
- Source symbol: `src/farmbench/engine/soil.ts#isTrafficable`,
  `src/farmbench/engine/scheduler/index.ts#runScheduler`,
  `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
- Evidence class: **source-verified**.

## Findings at this stage

- CT-01 (Medium): no single shared trafficability gate. See findings-and-fixes.md.
- CT-02 (Medium): `trafficOverride` has no capability/variance prerequisite. See
  findings-and-fixes.md.
