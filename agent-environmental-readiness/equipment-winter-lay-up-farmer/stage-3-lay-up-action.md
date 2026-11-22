# Stage 3 — Lay-up action

The persona wants to fog and store idle machines at a real cost. Under `realism_v1`, `applyMachineLayUp` does mutate state and settle cash; under the default `standard` ruleset it does nothing, and in neither case can an agent request the action — it is an automatic Night event. [[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]] [[lat.md/tool-domains#Tool domains#Registry groups]]

## What works

- `applyMachineLayUp` (`src/farmbench/engine/machinery-system.ts:807-865`) is a genuine state mutation. It posts a ledger entry debiting `repairs` and crediting `cash` for `MACHINE_LAY_UP_COST_CENTS = 8_500` (`:785`, `:820-837`), then stamps `laidUp: true`, `layUpYearIndex`, and `layUpDay` on the machine (`:838-849`) and appends a `MACHINE_LAID_UP` notice (`:850-862`). `applyEffects` recomputes cash from the ledger, so the cost is settled, not cosmetic.
- It is idempotent and scoped: it skips machines already laid up (`:812`), out-of-service machines (`:813`), and machines bound to an `active`/`reserved` work order (`:814-819`), and it runs only on the Night tick (`:216-220`).
- The machinery system that calls it is always assembled: `machinery` is in `src/farmbench/engine/tick.ts:27` and `src/farmbench/engine/systems.ts#standardSystemNames:119-140`, so the hook is not orphaned in either ruleset.
- `MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` (`:788`) is emitted with a unique id and reaches the capped notice list in `buildObservation` (`src/farmbench/engine/observe.ts:42,1006-1021`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **Default ruleset no-op (F-01).** The first line of the function is `if (state.runConfig?.rulesetId !== 'realism_v1') return state;` (`:808`); the source comment says "Standard is a byte-identical no-op" (`:783`). The published reference baseline is `standard` (`docs/reference/scripted-year-baseline.json`, `"ruleset": "standard"`), so the audited tech tree does not exist in the benchmark's default configuration.
- **No lay-up tool (F-03).** `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:144`) exposes `get_machinery_status`, `buy_machine`, `sell_machine`, auction/repair tools, `schedule_maintenance`, `configure_machine`, `lease_machine`, `calibrate_equipment`, `refuel`, contractor tools, and `refuel_generator` — but no `lay_up_machine`, `store_machine`, or fogging action. A grep of `src/farmbench/tools/input-schema-fallbacks.json` finds no tool name containing `lay`. There is no dispatcher route, no schema, and no `enablingTool` for storage.
- **Automatic, not chosen (F-03/F-07).** The action fires on the first freezing-season Night when a machine happens to be idle and serviceable. The agent cannot choose timing, decline the $85 charge, budget for it, or dry-run it. [[lat.md/tool-domains#Dry run]] wraps only machinery tools — and lay-up is not one.
- **No year rollover.** `laidUp === true` is never cleared anywhere in `src/`, so a machine stored in year 1 stays stored forever and the $85 charge is not repeated in year 2. This matters for `--years 2` runs even though the reference year is one year.
- **Cost is uncalibrated.** A flat 8500 cents is charged for every machine regardless of implement size, condition, or whether any cold exposure was avoided; the notice text is the only explanation the agent gets (`:858-861`).
- **Notice is a dead end (F-04).** `noticeEnablingTool` (`observe.ts:2165-2179`) has no `MACHINE_LAID_UP` case, so the notice carries no follow-up action.

## How to fix

- Add a `lay_up_machine` tool in the `machinery` domain (`registry/machinery.ts`, next to `schedule_maintenance` at `:547-589`) with `machineId`, optional `grade`/`fogging` detail and `dry_run`; make it the authoritative way to set `laidUp` and post `MACHINE_LAY_UP_COST_CENTS`, and have `applyMachineLayUp` demote to a guarded autopilot only when an explicit policy opts in.
- Move or duplicate the gate out of `rulesetId !== 'realism_v1'` (`:808`) so the mechanic is observable in the default `standard` runs, or publish the ruleset requirement prominently in `get_machinery_status`.
- Reset `laidUp` (and `layUpYearIndex`/`layUpDay`) at crop-year rollover in the state canonical seam (`src/farmbench/engine/state/land-state.ts:71-80`) and add a test for a second-year charge.
- Calibrate the cost per machine class and return `costCents`, `dueDay`, and `daysUntilFreeze` in the tool result; add a `MACHINE_LAID_UP` case to `noticeEnablingTool`.

## Evidence

Source-verified: `src/farmbench/engine/machinery-system.ts:67,71-287,216-220,783,785,788,807-865`; `src/farmbench/tools/registry/machinery.ts:144,547-589`; `src/farmbench/tools/input-schema-fallbacks.json` (no `lay*` tool); `src/farmbench/tools/input-schema-fallbacks.ts:11-13`; `src/farmbench/engine/tick.ts:27`; `src/farmbench/engine/systems.ts:119-140`; `src/farmbench/engine/state/land-state.ts:71-80`; `src/farmbench/engine/observe.ts:42,1006-1021,2165-2179`; `docs/reference/scripted-year-baseline.json`. Runtime dispatcher probe unavailable (environment EIO / no `bun`), see folder README.
