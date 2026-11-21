# Stage 7 — Profit

## Intended behavior

`lat.md/scoring#NAV and outcomes` makes NAV the single scored source of truth; `lat.md/agent-readiness` expects persona audits to ask whether a fixed-seed 365-day year rewards the strategy and punishes misses. For this persona, the question is whether the birth window changes profit through surviving, saleable head — or is cosmetic.

## What works now

- A full 365-day season is reachable through the public dispatcher. Using `advance_one_day` (the out-of-reflection day path in `src/farmbench/runner/dispatcher.ts:1213-1234`) a seed-1 noop run advanced to day 365; `snapshot(run)` returned a holding-basis NAV.
- Probe evidence (seed 1): opening NAV 26,586,000 cents; noop day-365 NAV 22,090,360 cents, cash 4,605,692 cents — a ~44,956-dollar-equivalent decline, consistent with the repository's published finding that the reference result loses roughly $50k on every fixed seed with no profitability floor (`lat.md/agent-readiness`, `lat.md/validity-evidence#Baselines`). This is an external-calibration item, not a wiring defect (CN-11).
- Neonatal actions that cost money do settle: minerals consume a priced inventory lot; copper toxicity posts a real vet bill; `assist_birth` and `lambing_prep` post vet fees. Avoiding copper poisoning therefore genuinely saves cash in a run.

## What is broken or missing now

- **Neonatal discipline does not move revenue (CN-01/CN-02, Critical).** Colostrum is free and has no survival effect; corrected minerals only add +0.5 health; there is no weaned-head state or premium for high-survival calves. No sale price, NAV bucket, or score field reads `calvesFed`, `calvesMissed`, or weaned head. Feeding every calf in the window and missing every calf produce the same head count, the same saleable lots, and the same NAV. The birth window is cosmetic in the scored sense.
- **A naive neonatal-only season fails for ordinary husbandry reasons (observed).** A probe that bought 40 bred ewes and then fed no forage/water ended with the sheep herd at 0 head and the run freezing early (bankruptcy stops the day cascade at `src/farmbench/runner/dispatcher.ts:1229-1231`). That is a feed/reserve problem, not a neonatal-tool defect, but it means the persona cannot demonstrate a profitable neonatal-only season without also doing basic herd feeding — which is explicitly outside its edge.
- **No profitability floor (CN-11, Medium, by design).** The fixed-cost/yield calibration and profitability-floor decision are tracked as still-open in `lat.md/agent-readiness` and `lat.md/validity-evidence`. Per the operator brief this requires external economic data or a product decision; it should not be patched with arbitrary constants.
- **Opportunity guidance omits neonatal actions (Medium).** `buildObservation`'s four-item opportunity slice (`lat.md/tools#Observations`) is sourced from `src/farmbench/engine/profit-opportunities.ts` and does not list `give_colostrum`, `supplement_minerals`, or `assist_birth`, so a text-only agent is never nudged toward the persona's own highest-value actions.

## Exact fixes

1. Implement CN-01/CN-02 first (neonate survival factor + weaned-head state). Until colostrum and mineral discipline change the number of saleable head, no pricing change can reward them.
2. Add a weaned-calf/cull-lamb NAV line and sale price that reflects weaned head and health, settled through `src/farmbench/engine/scoring.ts#computeDetailedNav` and `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; verify with a paired seed-1 run that "all calves fed" outscores "all missed".
3. Add the neonatal actions to `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` with `tool`, `label`, and `requires` entries so the observation can surface them.
4. Treat CN-11 as a product/external-data task: publish the fixed-cost/yield calibration and a profitability floor with reviewed constants, not ad-hoc numbers, before claiming the scenario is profitable.
