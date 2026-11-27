# Stage 7 — Profit

Question: does a fixed-seed 365-day year make extremes consequential and repair worthwhile?

## Design intent

`README.md` and `lat.md/validity-evidence` define the fixed-seed reference; `lat.md/agent-readiness.md#Environmental-effect prompts` asks whether a mechanic moves NAV and a profitable year.

## What works

- Damage reaches cash (fire repair postings `events.ts:359-386`), energy revenue (`diversified-enterprises.ts:728-745`), and NAV (`scoring.ts:270-363`). `repair_structure` (`machinery-repair.ts:297-364`) has a priced cost and a real condition/resale recovery, so a careful-vs-neglect comparison is mechanically meaningful.
- There is a harness scenario `compound-disaster-year` (`src/farmbench/runner/scenario-library.ts:168-175`) whose driver `compound_disaster_year` arms `hail_replant_squeeze` at day 90 (`src/farmbench/runner/lifecycle-drivers.ts:687-693`), so the benchmark can create a storm year.
- `ENVIRONMENTAL_LENSES` includes `structure_condition` with a priced NAV counterfactual (`lifecycle-drivers-environmental.ts:6-12,98-115`).

## What is broken / missing

- The shipped fixed-seed reference (`docs/reference/scripted-year-baseline.json`) has no storm/panel scenario and no storm-hardening arm; seed 1 is −470,673 c. A read-only seed-1 year probe produced no storm event and no outage, so the persona's fixed seed is non-consequential for panels.
- No public tool arms a campaign, so an agent playing from the canonical opening cannot choose a derecho/blizzard year (stage 4).
- There is no `panel_damage`/`storm_resilience` counterfactual lens; the generic `structure_condition` lens does not tie to energy revenue or repair ROI.

## How to fix

- Publish a `storm_year` scenario/driver on seeds 1-3 that arms `hail_replant_squeeze` or `derecho_recovery`, converts a field, and compares repaired vs unrepaired NAV/energy revenue.
- Add a `panel_damage` lens varying structure condition and asserting careful > control on both cash (energy settlement) and NAV.
- Expose campaign arming (stage 4 fix) so the agent can trigger the playbook it is supposed to manage.
