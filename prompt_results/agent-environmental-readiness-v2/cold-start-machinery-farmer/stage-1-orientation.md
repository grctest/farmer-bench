# Stage 1 — Orientation (cold-start farmer)

Verdict: **Works.**

## What works

- **[S]** `get_machinery_status` publishes machine condition, fuel regime, `coldStartRiskPct`, `laidUp` and freezing state; `lat.md/machinery-labor.md#Machinery wear` documents the condition/breakdown basis an agent must monitor.
- **[S]** `machinery.ts#machineGrounded` and `#coldStartFailureRisk:1307` are shared by the scheduler and the Night pass, so the same risk the agent sees is the one that gates work.

## What is broken / missing for an AI agent

- **[S]** `F-05`: `daysUntilFreezingSeason` is not published, so the agent cannot plan winter-diesel purchases or lay-up before the freeze (the capability gate also ignores `winterDiesel === undefined`).
- **[S]** The risk band is an inline literal rather than a named published constant (`F-02`).

## Fix

Publish `daysUntilFreezingSeason` and the exported `COLD_START_UPSET_PCT` in the machinery status view.

## Evidence

[S] `src/farmbench/engine/machinery.ts:1307-1313,1248`, `src/farmbench/engine/scheduler/machine-capability.ts:233-243`, `lat.md/machinery-labor.md#Machinery wear`.
