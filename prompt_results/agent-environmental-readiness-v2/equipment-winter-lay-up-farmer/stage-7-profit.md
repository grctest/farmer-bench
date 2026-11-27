# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward proper lay-up and punish neglect?

## Design intent

`README.md` and `lat.md/validity-evidence`: published fixed-seed reference outcomes; `lat.md/agent-readiness.md#Environmental-effect prompts`: whether a mechanic reaches NAV and profit.

## What works

- The careful action has a definite cost and the neglected action has a definite asset-value consequence (stage 6), so a paired comparison is mechanically well-defined. `get_machinery_status` exposes both bases for the comparison.
- `src/farmbench/engine/machinery-system.ts:984-1051` runs in both `standard` (opt-in) and `realism_v1` (automatic) rulesets, and the night dispatch at `:304-308` guarantees it executes every season.

## What is broken / missing

- No fixed-seed scenario/driver calls `lay_up_machine`; `src/farmbench/runner/scripted.ts` has no lay-up step and `docs/reference/scripted-year-baseline.json` has no lay-up scenario. Seed 1 is −470,673 c.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6-12` has no machinery/lay-up lens, so there is no careful-vs-neglect NAV counterfactual for storage.
- The default `standard` opening never lays machines up automatically, so an agent that ignores the mechanic pays nothing and (because implements are exempt and damage is capped) loses only a bounded amount of resale value — the penalty is real but modest relative to a $85/machine cost.

## How to fix

- Add a `lay_up_year` driver that stores half the fleet and leaves half exposed on seeds 1-3, then publishes the NAV/profit delta in the reference artifact.
- Add a `lay_up` lens to `ENVIRONMENTAL_LENSES` varying `laidUp` and `layUpYearIndex` and asserting careful > control on NAV.
- Publish the break-even economics (cost vs avoided cold-soak) so the strategy is legible to an agent.
