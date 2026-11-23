# Stage 1 — Orientation

The agent needs to see engine hours, condition and the full-condition resale basis before deciding to repair or sell. Part of this works: `get_machinery_status` reports hours and condition, but the comprehensive `buildObservation` view exposes neither, and no tool anywhere publishes `fullConditionValueCents` or machine `resaleValueCents`, so the value basis behind the strategy is invisible to a tool-only agent.

## What works

- `get_machinery_status` is registered (`src/farmbench/tools/registry/machinery.ts:154`, phase `*`) and returns per-machine `condition`, `engineHours`, `outOfService`, `hoursUntilService`, `grounded`, `readyTick`, `repairTimeDays`, `repairVendor`, `fuelTankL` and cold-risk data (`:209-252`). Its arguments are reachable: the fallback schema lists `machineId`/`machine_id` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.get_machinery_status`). [[lat.md/tool-catalog#Machinery and labor]]
- Condition is genuinely simulated, not a static flag: `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:125-127`) takes `lastProgressHours` from the active work order (`:139-147`) and applies `applyMachineWear` (`:184-226`), which increments `engineHours` and rescales `resaleValueCents` (`src/farmbench/engine/machinery.ts:145-170,243-255`). [[lat.md/machinery-labor#Machinery wear]]
- `buildObservation` (`src/farmbench/engine/observe.ts:895`) does publish a machinery-shaped `infrastructure` view, and structures there carry `condition` and `resaleValueCents` (`:704-708`, `:1064-1068`, attached at `:2040`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **Machines are read without their value.** The `infrastructure.machines` type has only `machineId`, `coldStartRiskPct`, `laidUp`, `freezing` and `mudWorkHours` (`observe.ts:695-703`); the builder emits exactly those five fields (`:1054-1063`). No `engineHours`, `condition`, `resaleValueCents` or `fullConditionValueCents` reach `get_observation`, even though the sibling structure view shows condition/resale.
- **No valuation tool exists.** Grep over `src/farmbench/tools/` finds `fullConditionValueCents` only in the *handler* of `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:5,175`), never in response data; `resaleValueCents` appears only in internal purchase/sale math (`registry/machinery.ts:404-411,500`; `registry/finance.ts:687-696`). An agent can infer `condition` and `hours`, but cannot quote the stable full-condition basis or the current resale value before acting.
- The persona's "recheck full-condition value and age depreciation" step therefore has no read surface: `machineAgeYears` is not exported through any tool (`src/farmbench/engine/machinery.ts:901` has no tool-layer caller). [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Extend `Observation.infrastructure.machines` (`observe.ts:695-703`) with `engineHours`, `condition`, `resaleValueCents`, `fullConditionValueCents` and `estimatedAgeYears: machineAgeYears(engineHours)`, and populate them at `:1054-1063` from the live machine state.
- Add a read-only `get_machine_valuation` tool that returns the engine quote (`fullConditionValueCents(machine)`, `resaleValueAtCondition`, the auction hours/age factors) without mutating state, and expose its `machineId` key in `input-schema-fallbacks.json`.
- If exposing the basis is considered operator-only, at minimum return it in `sell_machine` / `settle_machine_auction` preview data via `dry_run` so an agent can compare repair cost against realised value.

## Evidence

Source-verified: `registry/machinery.ts:154,209-252`; `observe.ts:695-703,895,1054-1063,2040`; `machinery-system.ts:125-147,184-226`; `machinery.ts:145-170,233-255,901`; `input-schema-fallbacks.json#tools.get_machinery_status`. The single seed-1 probe was a no-op loop and did not call any observation/machine tool, so the reachability claims rest on registry + caller traces. [[lat.md/tool-catalog#Machinery and labor]]
