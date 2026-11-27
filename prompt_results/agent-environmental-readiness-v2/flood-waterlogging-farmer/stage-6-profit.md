# Stage 6 — Profit

**Verdict: COSTS ARE REAL; NO PUBLISHED FLOOD-RESPONSE PROFIT PROOF.**

- Fast response pays in mechanics: unmitigated flood incidents post 22,000 cents/day at Night (`src/farmbench/engine/emergency-response.ts#advanceIncidentsNight:412-`), while the three playbook actions together cost 9,000 cents (`:40-53`) and protect machinery/structures. Tile installation and drainage notices have real costs and water effects (`tile-drainage.ts#tileInstallationCostCents:141`, `agronomy-field-weather.ts:257-295`).
- But no fixed-seed season demonstrates net profit from drainage + fast playbooks. `docs/reference/scripted-year-baseline.json` seed 1 is unprofitable (`profitCents: -20105289`); root `README.md:3-5` disclaims it as an AI evaluation. **Source-verified from committed artifacts; no runtime probe run here.**
- The calibrated `major_flood` band (14-21 zero-trafficability days, `calibrated-weather.ts:295-304`) is not wired into the live event, so the severity an agent plans against may differ from the settled loss.

Design intent: `lat.md/design-decisions.md#Evidence over claims`; `lat.md/weather.md#Seed and rate authority`.
