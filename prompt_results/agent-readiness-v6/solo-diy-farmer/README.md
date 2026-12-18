# Solo do-it-yourself farmer (no employees) - agent-readiness audit

Prompt: `prompts/scenario-prompts/04-solo-diy-farmer.md`
Audited: FarmBench source tree at `/workspace/farmer-bench` (`realism_v1`, sole ruleset).
Mode: **source-only audit**. No tests, no full check chain, no live model provider and no dispatcher probe were run (operator constraint; probe not authorized). Therefore **no claim below is runtime-probed**.

**Overall verdict: Partially functional**

- **Technical support: Partially functional.** The single-owner loop is exposed, reachable and executed over the real tool surface: one owner crew slot is derived from state (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`), work orders bind `W-owner` (`src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`), the scheduler progresses one order at a time and applies fatigue slip (`src/farmbench/engine/scheduler/index.ts#slipForOperator`), chores mutate directly, and the four-phase day with `end_phase`/`end_day`/`advance_one_day`/sleep runs through one dispatcher (`src/farmbench/runner/dispatcher.ts#invokeToolCore`). The loop is supported, but the owner's hour authorities disagree with each other, a paused operator order can hold the only owner slot, T2/T3 machine acquisition requires a certification only a hired worker can earn, the published pumpkin hand-harvest cost is never settled, and cancellation never books the published sunk cost.
- **Economic result: Not established.** There is no fixed-seed no-hire margin. The only committed no-hire 365-day artifact is unprofitable on every published seed (`docs/reference/scripted-year-baseline.json`: -23,045,970 / -27,508,202 / -16,597,981 cents against a 35,110,638-cent opening NAV), and it records zero harvested crop lots, so it cannot demonstrate a harvesting solo season either. It is committed-artifact evidence of a negative result, not proof that no solo strategy can profit.

## Persona record

| Item | Value |
|---|---|
| Seed | `1` (fixed for any hypothetical run; **no run executed**) |
| Ruleset | `realism_v1` (sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` opening from `src/farmbench/engine/scenario.ts#buildStartingState`: field `F-001` (40 ac, 200 m x 809 m, two zones), 10,000,000c cash, opening fleet, layer herd `H-001` (60 head), 1,000 L opening diesel |
| Horizon | 365 days / 1,460 ticks (4 phases/day), one crop year |
| Persona | Owner is the entire crew: never hires a worker, never uses `assign_task`, never delegates a work order. Ignores `crewHint`/`hire_worker` and contractor levers. |
| Production choice | `corn_early`/`soybean` rotation (the shipped scripted rotation) plus the opening layer flock; hand-harvest and flower enterprises examined as boundary cases |

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) | Partially functional |
| 3 | Work execution | [stage-3-work-execution.md](stage-3-work-execution.md) | Partially functional |
| 4 | Daily life loop | [stage-4-daily-life-loop.md](stage-4-daily-life-loop.md) | Partially functional |
| 5 | Rest and resume | [stage-5-rest-and-resume.md](stage-5-rest-and-resume.md) | Partially functional |
| 6 | Production and sale | [stage-6-production-and-sale.md](stage-6-production-and-sale.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Supporting documents:

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings, exact fixes, positive/negative regression scenarios.
- [verification.md](verification.md) - method, symbol verification table, evidence inventory, coverage gaps.

## Evidence labels

- **source-verified** - read directly in current `src/farmbench` source during this session.
- **committed-artifact** - a checked-in artifact or lat.md statement: dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - **none** in this audit.
- **historical** - prior audit notes, used only as leads after current-source analysis. The prior v6 report archive named by the operator (`/tmp/opencode/agent-readiness-v6-archive/solo-diy-farmer/`) was not present in this environment, so no historical document was consulted.

## Scope guardrails applied

The owner's home life and succession planning were not audited. Owner fatigue appears only as an operational constraint on tool availability and capacity. Worker injury/illness was read only where the solo owner shares a gate with hired labour. Foreman/management tech trees were not audited because this persona never hires. `plans/` and `deferred/` were not read, and no source, test, catalog, configuration or `lat.md` file was modified.
