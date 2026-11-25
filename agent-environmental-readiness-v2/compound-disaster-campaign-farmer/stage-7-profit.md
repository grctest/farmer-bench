# Stage 7 — Profit (compound-disaster-campaign farmer)

**Stage question:** does a fixed-seed 365-day year make the stacked campaign consequential and reward correct response, or is it cosmetic?

Verdict: **Partially consequential.** Campaign hazards drive real cash/NAV effects and there is a lifecycle driver with a provisional band, but no published fixed-seed scenario with a profitability floor, and capped amplification limits the payoff for correct response.

## What works

- Consequences are real: campaign steps become events (`events.ts:315-346`), `eventSeverityMagnitude` feeds storm outages, structure damage, flood asset exposure (`events.ts:504-559`) and market factors (`market-system.ts:172-176`); playbook containment changes posted losses (`emergency-response.ts:412-467`); all post to `ledger`/`cash` and reach `computeNav` (`src/farmbench/engine/scoring.ts#computeNav`).
- A `compound_disaster_year` lifecycle driver exists with a provisional NAV band (`src/farmbench/runner/lifecycle-drivers.ts:200-205,372-376`) and an opening transform arming `hail_replant_squeeze` at day 90 (`:692-693`).
- Careful-vs-neglect incident handling changes cash through `advanceIncidentsNight`, so a response has a measurable financial outcome.

## What is broken / missing

1. **No published fixed-seed campaign scenario (High).** `docs/reference/scripted-year-baseline.json` has 12 `mechanicScenarios` and no compound-disaster entry; `DRIVER_BANDS` for the campaign is only a provisional ratio band (0.3–3), not a profitability floor. No artifact proves a correctly-responded campaign year beats an ignored one at seed 1.
2. **Seed 1 reference year is a loss (High).** `scripted-year-baseline.json:16-23` shows −470,673 cents on seed 1.
3. **Amplification ceiling limits reward (Medium-High).** See Stage 4: `eventSeverityMagnitude:92-96` clamps to 1, so stacking more hazards cannot increase high-severity losses.

## How to fix

- Publish a `compound_disaster_year` mechanic scenario with careful-vs-control NAV delta and a profitability floor in the reference artifact.
- Add a staged counterfactual test proving response (containment + asset protection) changes terminal NAV.
- Remove/raise the magnitude clamp for compound events (Stage 4) so correct overlap response pays.

Cross-refs: [[lat.md/scoring#NAV and outcomes]], [[lat.md/events-markets#Events]], [[lat.md/runner-scripts#Emergency response playbooks]].
