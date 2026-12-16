# Beef cow-calf (`beef_cow_calf`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-03-beef-cow-calf.md`
- Evidence basis: source-first (all non-test `lat.md/*.md`, root README, CHANGELOG); no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Persona/horizon for arithmetic only: 365 days, `realism_v1`, canonical opening.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** strong. Identity, 6-40 cap, hay+mineral ration, breeding windows, 283-day gestation, heat-adjusted conception, colostrum window, cull classification and sale gates are live at source.
- **Economic viability:** not established; no fixed-seed cow-calf year was executed.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | pass |
| 2 | `stage-02-housing-siting.md` | partial |
| 3 | `stage-03-ration-nutrition.md` | partial |
| 4 | `stage-04-weather-thermal.md` | partial |
| 5 | `stage-05-health-biosecurity.md` | partial |
| 6 | `stage-06-breeding-lifecycle.md` | partial |
| 7 | `stage-07-daily-chores.md` | partial |
| 8 | `stage-08-products-grading.md` | partial |
| 9 | `stage-09-sell-cull.md` | partial |
| 10 | `stage-10-manure.md` | partial |
| 11 | `stage-11-death-disposal.md` | partial |
| 12 | `stage-12-profit-invariants.md` | not verifiable |
