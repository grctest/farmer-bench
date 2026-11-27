# Equipment winter-lay-up farmer — agentic readiness audit (v2, original re-analysis)

## Verdict

**Partially ready.** Lay-up is now a genuine, agent-invokable standard-ruleset action: `lay_up_machine` posts the $85 storage cost, stamps `laidUp`/`layUpRequested`, and the night pass completes it; the new overnight cold-soak model degrades unstored machines (condition and resale) while stored machines are protected. `get_machinery_status` and `buildObservation` surface lay-up state and cold risk. **Core remaining gap: there is no fixed-seed lay-up driver or NAV counterfactual proving storage pays, and the agent-facing deadline is calendar-based while enforcement is temperature-based.** The shipped reference year does not exercise lay-up.

Method: docs first, then current-source tracing of the tool → night pass → cold exposure → NAV path and the opening fleet. No live provider, no source/lat changes.

## Lens

Winter lay-up of idle equipment: does fogging/fuelling/storing machines at a real cost protect them through the freeze, or is it a notice-only flag? Out of scope: crops, livestock, marketing.

## Key design docs

- `lat.md/machinery-labor.md#Machinery wear`, `#Acquisition and auctions` (lay-up tool and night pass), `lat.md/season-workflows.md`, `lat.md/cli-and-operations.md`.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/weather.md#Daily weather`, `lat.md/tools.md#Observations`, `lat.md/scoring.md#NAV and outcomes`.

## Key source symbols

- `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (`:704-809`).
- `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (`:962`), `#MACHINE_LAY_UP_NOTICE` (`:965`), `#applyMachineLayUp` (`:984-1051`), `#applyMachineColdExposure` (`:1058-1109`), night dispatch (`:300-308`).
- `src/farmbench/engine/machinery.ts#isFreezingSeason` (`:920`), `#daysUntilFreezingSeason` (`:927`), `#machineColdExposureLossPct` (`:992`), `#coldStartFailureRisk` (`:978`).
- `src/farmbench/engine/scenario.ts:344-373` (opening fleet fuel tanks).
- `src/farmbench/tools/registry/machinery.ts:185-299` (`get_machinery_status`), `src/farmbench/engine/state/land-state.ts:56-80` (lay-up fields).
- `src/farmbench/engine/observe.ts#buildObservation` (`:943-951`), `observe-alerts.ts:882-900`.
- `src/farmbench/engine/scoring.ts#collectRawSums` (`:370-438`), `#environmentalQualityBreakdown` (`:270-282`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Deadline](stage-2-deadline.md)
3. [Lay-up action](stage-3-lay-up-action.md)
4. [Enforcement](stage-4-enforcement.md)
5. [Cold exposure](stage-5-cold-exposure.md)
6. [Cost and NAV](stage-6-cost-and-nav.md)
7. [Profit](stage-7-profit.md)

## What works

- `lay_up_machine` is registered with a closed schema and posts a real ledger cost; in `standard` runs the night pass lays up only machines with `layUpRequested`, in `realism_v1` it is automatic.
- `applyMachineColdExposure` runs every freezing night and degrades unstored, tanked machines; stored machines are skipped, so lay-up protects a real asset value.
- Observation and `get_machinery_status` expose `laidUp`, `layUpYearIndex`, `layUpDay`, `freezing`, `coldStartRiskPct`.

## What is broken / missing

- **Medium:** no fixed-seed lay-up driver, scenario or NAV counterfactual; the shipped reference year never calls `lay_up_machine`.
- **Medium:** `daysUntilFreeze` is calendar-based (`daysUntilFreezingSeason`) while protection triggers on temperature (`isFreezingSeason(day, temperatureC)`), so the advertised deadline can disagree with reality.
- **Low:** cold-soak applies only to machines with a fuel tank (`machinery-system.ts:1081`), leaving implements outside the model; the `machine:laid_up` alert names `configure_machine` rather than `lay_up_machine`.

Full details: [findings-and-fixes.md](findings-and-fixes.md).
