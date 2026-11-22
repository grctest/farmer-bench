# Stage 1 — Orientation

The agent's first move is `get_machinery_status` to see machine condition, fuel, and any freezing-season state. The tool is live and phase-safe and reports condition and fuel grade, but it has **no freezing flag, no cold-start risk number, and no fuel-warning field**, so the agent cannot perceive the hazard it is supposed to manage. The only cold signal anywhere in the public view is a `FUEL_GELLING_RISK` notice that carries no enabling tool.

## What works

- `get_machinery_status` is registered in `src/farmbench/tools/registry/machinery.ts:145-221` with `phase: '*'`. It returns per machine: `condition`, `engineHours`, `outOfService`, `grounded`, `hoursUntilService`, `maintenanceScheduled`, `delivered`, `readyTick`, `partsStatus`, `fuelTankL`, `fuelCapacityL`, `winterDiesel`, `calibrationDays`, plus an eight-week contractor quote table. Source: `machinery.ts:185-216`. [[lat.md/tool-catalog#Machinery and labor]] [[lat.md/cli-and-operations#Command surface]]
- `winterDiesel: machine.winterDiesel === true` is surfaced (`machinery.ts:212`), so once the agent has refuelled with winter grade it can confirm the protection is stamped.
- `get_observation` publishes notices from `state.notices` up to `MAX_OBSERVED_NOTICES = 100` (`src/farmbench/engine/observe.ts:42, 1006-1020`); the `FUEL_GELLING_RISK` notice emitted by the machinery tick therefore reaches the agent, albeit buried in a recent-notice slice. [[lat.md/tools#Observations]]
- A breakdown-paused order is published as an alert that names both recovery tools: `src/farmbench/engine/observe.ts:908-910` — "call repair_machine, then activate_work_order with machine_id and operator to resume". [[lat.md/tool-domains#Work-order tools]]
- Fleet reads work in every phase, and the machinery system is a canonical tick system (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:27`; `src/farmbench/engine/systems.ts#createStandardSystems:171-177`), so state is fresh after each `endPhase`. [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **No freezing-season state in the status call.** `get_machinery_status` has no `freezing`, `coldStartRiskPct`, `isFreezingSeason`, or `temperatureC` field (`machinery.ts:185-216`). The agent must infer the season from `state.clock.day` — which no public read exposes directly — or from the weather forecast tool, without any mapping to `isFreezingSeason(day <= 45 || day >= 330)`. The stage-1 requirement "does the agent see freezing-season state?" is answered **no**.
- **No cold-risk readout.** The only cold-specific datum is the boolean `winterDiesel`; there is no `coldStartFailureRisk` (0.25) or operative 5% hazard published, so the agent cannot compare "summer fuel in freeze" vs "winter fuel" in a number. This is the same gap recorded as MSH-09 in `agent-readiness-v3/maintenance-shop-farmer/findings-and-fixes.md`.
- **The gelling notice is advisory-only.** `noticeEnablingTool` (`observe.ts:2165-2179`) maps `MACHINE_BREAKDOWN` → `repair_machine` but has no `FUEL_GELLING_RISK` case, so the agent sees "Summer-grade diesel ... risks gelling" with no pointer to `refuel` and no `grade:'winter'` argument hint. Its `MACHINE_BREAKDOWN` case is itself dead: no emitter writes that code in `machinery-system.ts`.
- **No alert source for cold.** The `allAlerts` assembly at `observe.ts:885-970` combines ~30 domain alert functions; none is a machinery/cold/fuel alert. A heavy freeze produces no proactive alert before damage, only a notice after work has already been done on a freezing day. [[lat.md/weather#Work windows]]
- **Fresh-farm blindness.** Starting machines have no `fuelTankL`/`winterDiesel` (`src/farmbench/engine/scenario.ts:312-325`), so `winterDiesel: false` on day 1 is not "summer diesel in a tank" — it is "no fuel regime at all". The tool does not distinguish the two.

## How to fix

- Add `freezing: isFreezingSeason(state.clock.day)`, `coldStartRiskPct` (the operative additive hazard, derived from `winterDiesel` and the season), `fuelGrade: machine.winterDiesel ? 'winter' : 'summer'`, and `inFuelRegime: machine.fuelTankL !== undefined` to the `get_machinery_status` data at `src/farmbench/tools/registry/machinery.ts:185-216`.
- Add a `FUEL_GELLING_RISK → refuel` case to `noticeEnablingTool` (`src/farmbench/engine/observe.ts:2165-2179`) and delete the unmapped `MACHINE_BREAKDOWN` case or add the matching emitter in `createMachinerySystem`.
- Add a `machineryAlerts()` source to `buildObservation` (`observe.ts:885-970`) that fires on a freezing day when any machine has `fuelTankL > 0 && winterDiesel !== true`, with `enablingTool: 'refuel'` and `grade: 'winter'` in the message.

## Evidence

Source-verified: `tools/registry/machinery.ts:145-221`; `engine/observe.ts:42, 885-970, 1006-1020, 2165-2179`; `engine/scenario.ts:312-325`; `engine/tick.ts:18-35`; `engine/systems.ts:119-177`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
