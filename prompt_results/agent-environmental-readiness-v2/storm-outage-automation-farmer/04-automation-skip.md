# Stage 4 - Automation skip

Question: do standing automation rules genuinely stop safely when the grid is down?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Rules are evaluated at Night and gated by power.** `runNightAutomations` (`src/farmbench/engine/automation.ts:498-826`) loops enabled rules; the irrigation timer path checks `powerAvailable(next) && automationLoadWithinBackup(next)` before executing an asset (`:525`), and every rule/asset path records `applied: false, reason: 'power_unavailable'` when power is missing (`:586-600`, `:713-717`, `:767-775`).
- **Skips are visible.** Each skip appends a `POWER_UNAVAILABLE` notice with the rule id, load and enabling hint (`automation.ts:592-600`, `:716-725`), and the executions are summarised into `NOTICE-AUTO-*` notices by the scheduler (`src/farmbench/engine/scheduler/index.ts:2246-2270`).
- **The last Night's executions persist** in `extendedSystems.lastAutomationNight` (`automation.ts:812-825`) and are published by `get_power_status` (`src/farmbench/tools/registry/operations.ts:929-931`).
- **The load gate is the same authority as availability.** `automationLoadWithinBackup` delegates to `powerAvailable` (`src/farmbench/engine/automation-assets.ts:296-298`) instead of testing raw capacity.
- **Resumption is implicit and correct.** Rules re-check power each Night, so they run again once the grid is restored (no stale pause flag).
- An outage also pauses security controls that require power (`automation.ts:208`, `src/farmbench/engine/farm-security.ts:207,456,490`) and herd work (`src/farmbench/engine/herd-work.ts:597`).
- Committed test evidence of the intent: `tests/unit/engine/enh-power-continuity.test.ts:127` ("an outage pauses exactly the power-gated automation"), not run here.

## What is broken or missing

1. **Most other farm systems never consult power.** `powerAvailable` consumers are automation, automation assets, farm security, herd work, the diversified enterprise (digester build), scoring and power itself; stock-water supply, greenhouse climate energy, milking and grain drying do not check it. `powerLoadSheddingPolicy` publishes `skip_all` (`src/farmbench/engine/power-system.ts:770-800`) but no such skip exists for those systems (SOA-06).
2. **`automationLoadWithinBackup` is a duplicate name for `powerAvailable`** (`automation-assets.ts:296-298`), so the two conditions in the call sites are the same test written twice (`automation.ts:525,713,767`) - harmless but obscures which gate failed.
3. **The skip reason does not distinguish "no generator" from "generator too small" from "no fuel".** All three produce `power_unavailable`; the agent must consult `get_power_status` to learn which.

## Fixes

- Thread `powerAvailable(state)` into the critical-system gates that physically need electricity (stock-water pumps, greenhouse heat/vent, milking, dryer fans) or publish a `powerDependentSystems` map saying which are intentionally grid-independent.
- Replace the duplicated `automationLoadWithinBackup` calls with one and return a structured reason (`no_generator`, `load_over_capacity`, `no_fuel`, `grid_down`) from the power seam.
- Add a `powerSkipReasons` block to `get_power_status` derived from the same helpers.
