# Stage 7 — Profit

Question: does a fixed-seed 365-day year punish pushing through mud and reward patience?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` promises careful-vs-neglect counterfactuals; `lat.md/season-workflows.md` fixes 365 days.

## What works (source-verified)

- The engine makes pushing through costly and waiting enforceable (stages 2–6): real pause mutations, multiplier-driven wear/fuel, breakdown hazard from lower condition.
- A lens id `mud-trafficability-machine-wear-farmer` exists with arms `['firm','muddy']` (`lifecycle-drivers-environmental.ts:965-971`).

## What is broken / missing for an AI agent

- **High:** the lens is `fieldLens(...)` (`:425-439`) that patches `field.compaction` (0 vs 0.95) and machine condition/resale (`SOUND`/`WORN`, `:674-685`) but never runs a scheduler tick, soil moisture path, `trafficOverride` decision or wear roll. `scenario-library.ts#runLensCounterfactual` (`:788`) defaults `days = 1`; `runAllLensCounterfactuals` (`:830-838`) uses the default. No 365-day patience-vs-force profit evidence exists.
- `assessWorkWindow` does not close `spray`/`harvest` for trafficability (stage 3), so a careful agent following the work-window tool alone could still attempt blocked work and only be stopped later by the scheduler.

## How to fix

- Add a 365-day `trafficability` driver: on a fixed seed, run one arm that respects paused orders and one that forces mud work, and compare completed work, fuel, repairs, breakdowns and NAV.
- Align the work-window verdicts with the scheduler gate before publishing this as an agent-visible readiness claim.
