# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward proper lay-up and punish neglect?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` promises careful-vs-neglect counterfactuals; `lat.md/season-workflows.md` fixes 365 days.

## What works (source-verified)

- The engine makes neglect costly and storage priced (stages 3–6): 8,500 cents paid, condition/resale preserved, storm exposure spared, cold-start risk avoided.
- A lens id `equipment-winter-lay-up-farmer` exists with arms `['stored','exposed']` (`lifecycle-drivers-environmental.ts:947-953`).

## What is broken / missing for an AI agent

- **High:** the lens is `machineLens(...)` (`:457-471`) that only patches condition/resale to `SOUND`/`WORN`; it never calls `lay_up_machine`, never runs a freezing night, and never posts the 8,500-cent cost. `scenario-library.ts#runLensCounterfactual` (`:788`) defaults to `days = 1`; `runAllLensCounterfactuals` (`:830-838`) uses the default. The published delta is a valuation proxy, not a lay-up season.
- No lifecycle driver compares stored vs exposed fleets over 365 days with the real Night cold-exposure pass; the six-night cap (stage 5) means even such a driver would saturate early.

## How to fix

- Add a 365-day `winter_lay_up` driver: on a fixed seed, store the careful fleet via `lay_up_machine` and leave the control fleet out, then compare condition, resale, repair cash and NAV after the freeze window.
- Remove or disclose the six-night exposure cap so the comparison reflects the whole winter.
