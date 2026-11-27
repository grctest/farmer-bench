# Activated-domain invariants farmer — readiness audit index

Scope: one narrow systems lens — **do invariants, opportunities and night automations stay correct when the real optional domains activate?** The audit adopts a `--seed 1` tool-calling farmer, activates only the eight real domains (farm, livestock, apiary, bees, machinery, storage, manure, aquaculture), and checks per domain whether a validator, a visible opportunity and a night effect exist on the live caller chain. It does not re-audit generic invariants, observation fidelity, broad profitability, or invented domains (energy, protected cultivation). Home life and succession are out of scope.

## Probe setup

All observed results were produced by actually running the repository through its public surfaces with the working Bun (`/workspace/.tools/bun`, v1.4.4) and `FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-10`. No live model provider was invoked. The default `bun` in PATH was replaced with `/workspace/.tools` for every command. Probe scripts live under `/tmp/opencode/probe-interaction-10/probes/`; they import the live `src/` tree via relative paths and use `createRun` → `createSession` → `invokeToolCore` (the same dispatcher entry the scripted driver uses at `src/farmbench/runner/scripted.ts:826`), with `countRound: false` so one phase spans all setup calls. No `src/`, `tests/`, or `lat.md/` file was modified.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Environment smoke | `export PATH="/workspace/.tools:$PATH"; bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, stateHash `e4f7b0d0af969c2…` |
| 365-day baseline | `bun run farmbench run --seed 1` | `steps: 1460`, `navCents: 20052656`, `finalHash: 5be0f980e8e0…` |
| Tool inventory | `bun /tmp/opencode/probe-interaction-10/probes/list-tools.ts` | domain-activation tools enumerated (`buy_livestock`, `manage_bees`, `buy_machine`, `build_root_storage`, `file_report` mmp, `build_fish_pond`); only `manage_livestock`-family tools carry `prerequisite: 'livestock'` |
| Activation/observation | `bun …/probes/activation.ts` | seed-1 opening already has `farm, livestock, machinery, storage` active; `manage_bees establish` adds `apiary, bees` and `bees` jumps to opportunity slot 1; `build_fish_pond` adds `aquaculture` and `pond` enters top 8; `file_report mmp` → `PREREQUISITE` (AU below 500) |
| Night automations | `bun …/probes/night.ts` | no rules/assets → `executions: []` across all active domains; all five rule kinds → 4× `no_execution_seam`, only `irrigation_timer` attempts a work order; with affordable assets → only `ventilation_controller`, `auto_feeder`, `auto_scraper`, `irrigation_controller` execute; apiary/bees, machinery, aquaculture never execute |
| Manure + observation | `bun …/probes/manure-observe.ts` | observation keys contain `domains` and `opportunities` but no night/automation/validator field; all-species buying leaves `effectiveAnimalUnits: 400` (below `MMP_ANIMAL_UNIT_THRESHOLD = 500`), so `file_report mmp` stays `PREREQUISITE`; engine-injected MMP makes `activeDomains` include `manure`, invariants still pass, yet opportunity list contains no `manure` lever and night executions stay `[]` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about active domains, opportunities and enabling tools before acting.
2. [Domain activation](02-domain-activation.md) — which real domains actually become active through concrete tools on `activeDomains`.
3. [Invariant coverage](03-invariant-coverage.md) — whether `assertStateInvariants` validates newly active domains.
4. [Opportunity coverage](04-opportunity-coverage.md) — whether `visibleProfitOpportunities` grows and refreshes with activation.
5. [Automation coverage](05-automation-coverage.md) — whether `runNightAutomations` touches newly active domains on a live tick.
6. [Per-domain seam matrix](06-per-domain-seam-matrix.md) — validator / opportunity / night-effect table for all eight domains.
7. [Invisible-domain check](07-invisible-domain-check.md) — domains stored in state but invisible to the agent or the clock.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and whether coverage is cosmetic.

## Top three findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `manure` becomes active and is validated and displayed, but `PROFIT_OPPORTUNITIES` has no manure entry, so neither `get_profit_levers` nor the observation slice can surface it.
2. **High** — `runNightAutomations` has no execution seam for apiary/bees, machinery or aquaculture; a live night tick with those domains active emits zero executions for them.
3. **High** — `machinery` and `storage` levers (`bootstrap_machine`, `storage`) have default relevance `0` and default availability `true`, so activating those domains never changes the agent's visible opportunity set.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/invariants.md#Invariant hub`, `lat.md/state-model.md#Active domains`, `lat.md/tools.md#Observations`, `lat.md/tools.md#Tool registry`, `lat.md/scheduler.md#Standing night automations`, `lat.md/simulation.md#Tick ordering`, `lat.md/state-seams.md`, `lat.md/catalog-domains.md`, `lat.md/tool-catalog.md`, `lat.md/agent-readiness.md` (records the known "four-item opportunity slice never rotates" gap), `lat.md/environmental-systems.md#Manure management`, `lat.md/livestock-systems.md#Routine procedures` (aquaculture tools).
