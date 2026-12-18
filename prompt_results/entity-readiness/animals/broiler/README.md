# Broiler (`broiler`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-02-broiler.md`
- Ruleset read: `realism_v1`, livestock detail `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`)
- Opening scenario reasoned about: canonical opening (herd `H-001`, 60 layers, 10,000,000 cash cents, 40 leased acres), no broiler present at open (`src/farmbench/engine/scenario.ts#buildStartingState`)
- Fixed seed recorded for arithmetic only: `farmbench` (the seed helpers default to). **No run was executed**, so nothing here is a fixed-seed result.
- Horizon: 365 days / 1,460 ticks, four phases per day.
- Evidence basis: source-first read of the broiler path in current `src/`, the non-test `lat.md/` design docs, root `README.md` and `CHANGELOG.md`, and the shipped catalog JSON. No `bun test`, no check chain, no live provider, no dispatcher probe. Nothing in this report is **runtime-probed**.
- Evidence classes used: **source-verified** (current code), **committed-artifact** (catalog JSON, lat.md, CHANGELOG), **historical** (prior reports). Runtime behaviour is explicitly *not re-probed* everywhere.

## Verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** Identity, batch bounds, catalog prices, phased ration gating, age-driven growth and the 63-day curve, the 21-day hatchery seam, state-derived meat-chicken grading, the unified sale gate and the HPAI constants are all live at source. The core loop is undermined by one year-end observation fault, a brooder chore that harms properly managed chicks, a hatchery placement path that bypasses the species cap, and an HPAI catastrophe chain that is bypassable and not self-triggering.
- **Economic viability: not established (and source arithmetic is unfavourable on the processor path).** No fixed-seed broiler year was run. Source-derived arithmetic at catalog prices shows the graded processor outlet pays about 722 cents/head at grade A against about 713-717 cents/head of chick+feed cost, while the live/cull outlet and the `process_livestock` lot pay about 1,003-1,005 cents/head for the same bird. Profitability therefore depends on which outlet is used, not on the husbandry, and the processor path is roughly break-even before mortality. No committed reference artifact was regenerated or re-read as current proof.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 7 |
| Medium | 7 |
| Low | 11 |

Full register with fixes and regression scenarios: `findings-and-fixes.md`. IDs `BR-nn` continue the prior broiler register (see `prompt_results/consequences/animals/05-broilers`); every one was re-derived from current source before being kept, and prior reports are treated as historical only.

## Stage index

| # | Document | Stage | Verdict |
|---|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | Identity, catalog and acquisition | fully functional |
| 2 | `stage-02-housing-siting.md` | Housing and siting (best/worst) | partially functional |
| 3 | `stage-03-ration-nutrition.md` | Ration and nutrition (good/bad) | partially functional |
| 4 | `stage-04-weather-thermal.md` | Weather and thermal conditions | partially functional |
| 5 | `stage-05-health-biosecurity.md` | Health and biosecurity | partially functional |
| 6 | `stage-06-breeding-lifecycle.md` | Breeding and lifecycle timing | partially functional |
| 7 | `stage-07-daily-chores.md` | Daily management chores | partially functional |
| 8 | `stage-08-products-grading.md` | Products and quality grading | partially functional |
| 9 | `stage-09-sell-cull.md` | When to sell and price by quality | partially functional |
| 10 | `stage-10-manure.md` | Byproducts and manure | fully functional |
| 11 | `stage-11-death-disposal.md` | Death, disposal and disease failure | partially functional |
| 12 | `stage-12-profit-invariants.md` | Profit, invariants and repeatability | not verifiable (no run authorized); invariants read source-clean |

## The 3 findings that matter most

1. **BR-16 (Critical)** - the broiler heat-window alert probes `clock.day + offset` up to day 366+, and `dailyWeather` throws above 365, so an observation read on days 363-365 with a live broiler is classified as a HARNESS_ERROR.
2. **BR-10 (High)** - the same 3.5 kg bird is worth ~722c at `send_to_processing` (72% dressing) but ~1,003-1,005c through `process_livestock`/live cull (full live lb at the meat price); the outlets disagree by ~39%.
3. **BR-01 (High)** - `check_brooder` writes `max(20, 33 - age)`, which `assessBrooder` calls cold from about day 6, applying 3 health and 2% of the *whole flock* as mortality per night while the stamp is fresh.
