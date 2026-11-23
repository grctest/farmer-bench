# Stage 5 — Lay-up

## Question

In a freezing season, does `MACHINE_LAY_UP_NOTICE` and its cost post at all in a standard season?

## Intended contract (docs)

`lat.md/machinery-labor.md#Acquisition and auctions` (line 41) says "`src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE` signals seasonal lay-up" with no ruleset qualifier. Root `README.md` (lines 13–14) defines `standard` as the default ruleset and `realism_v1` as opt-in. `lat.md/finance.md#Ledger` requires a balanced posting for any cost.

## What works

- The lay-up mechanic itself is real and posts cost when it runs. `src/farmbench/engine/machinery-system.ts#applyMachineLayUp:880` calls `applyEffects` to debit `repairs` / credit `cash` for `MACHINE_LAY_UP_COST_CENTS = 8_500` (line 858), sets `laidUp`, `layUpYearIndex`, `layUpDay`, and emits `MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` (line 861, emitted at line 937). It runs on Night ticks (caller at line 275).
- probe3's seed-1 `realism_v1` Night tick at freezing day 335: cash 10,000,000→9,915,000 (−85,000), `repairs` 0→85,000, postings 1→11, 10 machines laid up, 10 `MACHINE_LAID_UP` notices. `buildObservation` surfaced all 10 notices and their `Winter lay-up …` postings under `activity.postings` (probe5b).

## What is broken or missing for an AI agent

- **In the default `standard` season, lay-up never fires.** `applyMachineLayUp` returns immediately unless `state.runConfig?.rulesetId === 'realism_v1'` (line 864, after the freezing-season guard at 883). probe3's default-ruleset seed-1 Night tick at day 335 produced cash delta 0, `repairs` delta 0, posting delta 0, 0 notices and 0 laid-up machines. The documented guarantee is therefore opt-in only, contradicting the unqualified `lat.md/machinery-labor.md#Acquisition and auctions` statement — a standard-season agent never sees the lay-up code or pays the storage cost.
- **There is no agent-facing lay-up action.** `input-schema-fallbacks.json` advertises `lay_up_machine` and `get_freeze_status`, but probe6 found neither in the live `TOOL_REGISTRY` (410 tools; `layUpToolRegistered: false`, `findTool` returns null). In `realism_v1` lay-up is automatic; in `standard` an agent has no way to initiate it even if it wanted to.
- The `standard`/`realism_v1` divergence means a refueled machine (one with a `fuelTankL`, which enters the fuel regime) can lose condition overnight to `applyMachineColdExposure` (machinery-system.ts, added during the audit) in a season where the protective lay-up path is disabled — an asymmetry the agent cannot plan around through tools.

## Fix

1. Either implement a standard-season lay-up path (drop the `realism_v1` early return and let the same cost/notice post under `standard`), or explicitly document the gate in `lat.md/machinery-labor.md#Acquisition and auctions` and expose `runConfig.rulesetId` in `buildObservation` so the agent knows which season it is in.
2. Remove the phantom `lay_up_machine` / `get_freeze_status` hints from `input-schema-fallbacks.json`, or register real read/write tools that let the agent stage lay-up deliberately (and align their behavior with the engine seam).

## Evidence citations

`src/farmbench/engine/machinery-system.ts#applyMachineLayUp:880-886,930-937`, `#MACHINE_LAY_UP_COST_CENTS:858`, `#MACHINE_LAY_UP_NOTICE:861`, caller at `:275`; `src/farmbench/engine/observe.ts#buildObservation:667`; `--seed 1` `probe3.ts` (`layUpStandard`, `layUpRealism`), `probe5b.ts` (`observationLayUp`), `probe6.ts` (`layUpToolRegistered`).
