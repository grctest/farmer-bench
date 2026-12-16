# Fish pond (`animal-enterprises.ts` aquaculture) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-10-fish-pond.md`
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Persona/horizon for arithmetic only: 365 days, `realism_v1`, canonical opening.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** a bounded enterprise with real capital, stocking caps, season chain, Night tick, work-order harvest, state-derived grade and a catalog-authoritative 500c/lb price. The highest open item is FP-06: grade-C fish lots are refused by the only fish outlet.
- **Economic viability:** not established.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | pass |
| 2 | `stage-02-pond-siting-water.md` | partial |
| 3 | `stage-03-feed-nutrition.md` | partial |
| 4 | `stage-04-water-quality-season.md` | partial |
| 5 | `stage-05-health-mortality.md` | partial |
| 6 | `stage-06-lifecycle-timing.md` | partial |
| 7 | `stage-07-daily-chores.md` | partial |
| 8 | `stage-08-harvest-grading.md` | partial |
| 9 | `stage-09-sell-grades.md` | partial (FP-06 open) |
| 10 | `stage-10-byproducts.md` | partial |
| 11 | `stage-11-death-disposal.md` | partial |
| 12 | `stage-12-profit-invariants.md` | not verifiable |
