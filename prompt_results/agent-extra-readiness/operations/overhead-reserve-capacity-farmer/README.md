# Overhead-reserve-capacity farmer — readiness audit index

Scope: one narrow systems lens — **do per-phase overhead reserve, crew-hour slots and truck-slot bounds really constrain dispatch?** The audit runs fixed `--seed 1` seasons through the public tool surface, compares what `get_action_capacity` reports against what the scheduler actually binds, deliberately over-hires and over-orders until the reserve binds, and follows the result into a settled 365-day year. It does not audit broad farm profitability, nutrient/market tech trees, the farmer's home life, or succession.

## Probe setup

All observed results below were produced by actually running the repository with `bun` (project declares ≥ 1.3.14). The workspace default `bun` on `PATH` is broken, so every command was prefixed with `export PATH="/workspace/.tools:$PATH"` (verified `bun 1.4.4`, `node_modules` repaired). Every probe used the unique data directory `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-11`. No live model provider was invoked; all state changes go through `createRun → createSession → invokeTool`, and engine-symbol imports are read-only in-memory mechanism checks. No `src/`, `tests/`, `lat.md/` file or any project code was modified, and nothing was committed. Probe scripts and compact `--seed 1` outputs are in [probes/](probes/).

Environment verification and probes actually executed:

| Probe | Command (all with `PATH`/`FARMBENCH_DATA_DIR` exports above) | Observed result |
|---|---|---|
| Env check | `bun run farmbench smoke --seed 1` | exit 0, `smoke_completed`, `phasesAdvanced: 4` |
| Orientation / reporting | `bun probes/probe-orientation.ts` | `get_action_capacity` OK in morning; `crewHours 6`, `overheadReserveHours 1.36`, `availableCrewHours 5.66`, `schedulableCrew 1`, `trucks 1`, `machines 10`; **observation capacity view has only `active/queued/paused/machineSlots/crewSlots` — no reserve or schedulable fields** |
| Reserve binding | `bun probes/probe-reserve-binding.ts` | default resources dispatch full `5.497h` (order completes); explicit state reserve `1.36` shaves `0.34h`; explicit `24h` blocks dispatch to `0h`. `session.capacityResources = {crew:2,machines:1,trucks:1}` (no reserve field) |
| Crew-slot over-bind | `bun probes/probe-crew-slots.ts` | hire 2 → `crew 3`, `reserve 2.36`, **reported `schedulableCrew 2`**, `availableCrewHours 17.41`; auto-dispatch binds **3 operators** (`W-owner,W-1,W-2`) → `overBindsReportedSchedulableCrew: true` |
| Overload + trucks | `bun probes/probe-overload.ts` | 5 queued orders → 3 active / 2 queued (queues, does not over-bind past crew); 2 hauls with `trucks 1` → 1 active / 1 queued; **10 machines in fleet but trucks stays 1** (`trucksDerivedFromFleet: false`) |
| Booking gate | `bun probes/probe-booking-gate.ts` | with 2 operators already bound and `schedulableCrew 2`, the third activation is `queued`, `pausedReason: phase_capacity` — the gate holds one slot back |
| Fixed-seed year | `bun probes/probe-year.ts` | `outcome: completed`, `profitCents: 240167`, `ticks: 1460`, `finalHash b5ec822f…`; reserve reported at opening (`1.36h/day`) but never deducted on the default tick path |

Probe artifacts were kept small: six scripts and six compact JSON outputs (≤ 8 KB each) under [probes/](probes/).

## Stage documents

1. [Orientation](01-orientation.md) — can the agent see crew hours, truck slots and the per-phase reserve before committing orders?
2. [Capacity report](02-capacity-report.md) — does `get_action_capacity` report the slots the scheduler can bind?
3. [Reserve derivation](03-reserve-derivation.md) — is `overheadReserveHoursForState` deducted from every phase's usable hours?
4. [Crew-hour slots](04-crew-hour-slots.md) — does `availableCrewHours` bound how many operator slots bind?
5. [Schedulable slots](05-schedulable-slots.md) — does `schedulableCrewSlots` enforce the dispatch cap on all paths?
6. [Defaults](06-defaults.md) — is `DEFAULT_CAPACITY_RESOURCES` only a baseline overridden by live state?
7. [Overload probe](07-overload-probe.md) — with more orders than slots, does the scheduler queue rather than over-bind?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed 365-day year show reserve-constrained settled work?

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and exact fixes. Top three:

1. **Critical** — `get_action_capacity` reports `schedulableCrew` (reserve-held) but the tick's auto-dispatch binds up to full `crew`: with `crew 3 / reserve 2.36` the tool reports `2` and the scheduler binds `3` operators.
2. **High** — `createSchedulerSystem` deducts the overhead reserve only from an *explicit override* (default `0`), so `overheadReserveHoursForState` never reduces usable hours on the default path.
3. **High** — `availableCrewHours` has no engine-tick caller; it is a readout that bounds no dispatch decision despite being documented as a schedulable-hours conversion.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus the root `README.md`. Primary anchors: `lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Crew capacity caveat`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/machinery-labor.md#Hiring, morale, and comp`, `lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/tools.md#Observations`, `lat.md/tools.md#Tool registry`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/simulation.md#Phase clock`, `lat.md/agent-readiness.md#Final remediation pass (current implemented state)`. The `lat.md/scheduler.md#Capacity` guarantee — "per-phase overhead reserve holds back a minimum reserve from each phase" — and the `lat.md/scheduler.md#Crew capacity caveat` claim — "hiring or buying kit raises binding capacity" — are the contracts this audit tests.
