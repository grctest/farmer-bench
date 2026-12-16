# Broiler (`broiler`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-02-broiler.md`
- Evidence basis: source-first read of all non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; no runtime probe, no `bun test`, no provider. Nothing here is **runtime-probed**.
- Persona/horizon recorded for arithmetic only: 365 days, `realism_v1`, canonical opening.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** strong. Broiler identity, 300-2,500 batch bounds, phase ration, 63-day growth curve, state-derived meat-chicken grade, processing and sale gates, hatchery seam and HPAI draw are live at source.
- **Economic viability:** not established. No fixed-seed broiler year was run; the committed reference year is unprofitable on all published seeds.

## Stage index

| # | Document | Stage | Verdict |
|---|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | Identity and acquisition | pass |
| 2 | `stage-02-housing-siting.md` | Housing and siting | partial |
| 3 | `stage-03-ration-nutrition.md` | Ration and nutrition | pass (phase boundary resolved) |
| 4 | `stage-04-weather-thermal.md` | Weather and thermal | partial |
| 5 | `stage-05-health-biosecurity.md` | Health and biosecurity | partial |
| 6 | `stage-06-breeding-lifecycle.md` | Breeding and lifecycle | partial |
| 7 | `stage-07-daily-chores.md` | Daily chores | partial |
| 8 | `stage-08-products-grading.md` | Products and grading | pass (grade authority) |
| 9 | `stage-09-sell-cull.md` | Sell and price by quality | partial |
| 10 | `stage-10-manure.md` | Byproducts and manure | partial |
| 11 | `stage-11-death-disposal.md` | Death and disease failure | partial |
| 12 | `stage-12-profit-invariants.md` | Profit and repeatability | not verifiable |
