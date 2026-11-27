# Survival

A fixed-seed season stays solvent, but no profitability demonstration exists and a full extremes campaign was not staged end-to-end in this pass.

- **R** seed-1 no-op dispatcher season: 1,460 ticks, `bankruptcyReason:null`, `outcome:'completed'`, `profitCents:-23,097,395`, cash 9,038,311¢; scripted seed 1 `profitCents:-20,105,289` (`docs/reference/scripted-year-baseline.json`); seeds 1–3 all `profitable:false`. Neither the no-op nor the scripted driver enables a compound campaign in this probe.
- **S** campaigns are stageable through `createRun({disasterCampaign:{campaignId,startDay}})` (`facade.ts:145`) and `src/farmbench/engine/events.ts#armDisasterCampaign` with `DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000` (`:217`); `src/farmbench/runner/scenario-library.ts#STRESS_SCENARIO_PACKS` and `#SCENARIO_FAMILIES` declare packs but a family label alone does not arm hazards.
- **S** `scripts/check-reference-year.ts` has no profitability floor; `lat.md/scoring.md#Rankability and validity gates` requires external calibration before adding one. Finding EF-7 (Low, design): solvency is demonstrated, profitability is not; do not manufacture survivability by disabling packs or rewriting scoring.
- **R** no extremes-enabled 365-day run was executed in this pass; survival *under extremes* is explicitly unproven here.

Verdict: solvent baseline confirmed; crisis survivability and event-response value require a staged campaign probe plus calibration.
