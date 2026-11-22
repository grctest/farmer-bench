# Stage 4 — Breakdown hazard

Once risk is rolled, the failure path is the strongest part of the loop: a breakdown mutates real machine state, stops work, and has a documented recovery route. Cold is only one small additive term in the probability, so the hazard is genuine but only weakly attributable to freezing weather.

## What works

- `breakdownHazard` (`src/farmbench/engine/machinery.ts:64-75`) returns a bounded probability from condition and operating hours: `0.01 + 0.15·((100-condition)/100)·min(1,hours/10)`, capped 0.25; a well-kept machine at 10 h has a 1% base hazard. [[lat.md/machinery-labor#Machinery wear]]
- `rollBreakdown` (`machinery.ts:87-105`) draws from the dedicated `machinery` RNG stream keyed by seed, stream, day, phase, year, and machine id, so failures are deterministic and replayable. [[lat.md/simulation#Determinism]]
- In `createMachinerySystem` a failed roll produces a **real state mutation** (`src/farmbench/engine/machinery-system.ts:133-158`): the machine gets `outOfService: true`, a `readyTick` from `readyTickAfterDays` (2 days, or 5 if condition < 20), `partsStatus` from `hasSpareParts`, a `workshopJobId`, `applyMachineWear(..., wearFactor: 2)`, and its fuel tank is debited by the burn. This is not a notice-only outcome.
- Active/reserved work orders bound to a broken machine are paused with reason `'machine breakdown'` via `pauseWorkOrder` (`:175-188`; `src/farmbench/engine/scheduler/work-orders.ts:527-550`), and the observation layer names the recovery (`src/farmbench/engine/observe.ts:908-910`). [[lat.md/scheduler#Carry-over and resume]] [[lat.md/tools#Observations]]
- `repair_machine` settles a real cost through the ledger, applies a condition gain, stamps downtime/parts, and `activate_work_order` resumes the paused order (`src/farmbench/tools/registry/machinery-repair.ts:26-120`; `src/farmbench/tools/registry-work-order-activation.ts:725-734`; `src/farmbench/engine/scheduler/work-orders.ts:486-503, 552-560`). [[lat.md/tool-catalog#Machinery and labor]]
- `createMachinerySystem` is wired into `createStandardSystems` (`src/farmbench/engine/systems.ts:171-177`) and `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-35`), so the roll happens every tick in both standard and realism runs.

## What is broken or missing for an AI agent

- **Cold is a 5-point add-on, not a causal failure mode.** The `+ COLD_START_UPSET_PCT` term (`:129`) is added only for a refuelled, summer-fuelled machine doing work on a calendar-freezing day. There is no separate "engine did not start" outcome, no cold-specific downtime length, no cold-specific parts damage — the breakdown looks identical to a wear-related one. The persona cannot tell a cold start failure from an ordinary breakdown except by reconstructing the day and fuel grade.
- **Hazard rolls only when work is active** (`:86-92`). A machine sitting idle all winter never rolls, so the "freezing disables equipment" claim is never tested for idle equipment. Cold lay-up is a separate `realism_v1` Night mechanic (`:807-824`), so the default ruleset has no idle cold failure at all. [[lat.md/architecture#Rulesets and comparability]]
- **No breakdown risk in the status view.** `get_machinery_status` shows `condition` and `grounded` but not the current `breakdownHazard` or cold-adjusted probability (`src/farmbench/tools/registry/machinery.ts:185-216`). The agent cannot prioritize which machine to protect.
- **Broken enabling-tool mapping.** `noticeEnablingTool` has a `MACHINE_BREAKDOWN → repair_machine` case (`observe.ts:2172-2173`), but no emitter writes the `MACHINE_BREAKDOWN` notice code; the actual recovery path relies on the *work-order* alert at `:908-910`. A machine grounded with no paused order produces no actionable guidance. [[lat.md/tool-domains#Result codes]]

## How to fix

- Emit a `MACHINE_BREAKDOWN` notice (with seed/day/machine id and a `cold_start` cause flag) in the roll branch at `machinery-system.ts:133-158`, so the existing `noticeEnablingTool` case becomes live and the agent gets a tool hint even without a paused order.
- Add `breakdownHazardPct` and `coldAdjustedHazardPct` to `get_machinery_status`.
- Distinguish cold-start failures in state (e.g. `breakdownCause: 'cold_start' | 'wear'`) with a cold-specific `readyTick` and repair quote, so the persona's mitigation decisions have a measurable payoff.

## Evidence

Source-verified: `engine/machinery.ts:64-105`; `engine/machinery-system.ts:86-92, 112-158, 175-188, 785-824`; `engine/scheduler/work-orders.ts:486-560`; `tools/registry/machinery-repair.ts:26-120`; `tools/registry-work-order-activation.ts:725-734`; `engine/observe.ts:908-910, 2172-2173`; `engine/systems.ts:171-177`; `engine/tick.ts:18-35`. Runtime probe unavailable (environment EIO), see folder README.
