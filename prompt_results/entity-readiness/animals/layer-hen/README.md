# Laying hen (`layer`) — audit index

**Verdict: Partially functional.** The flock is simulated end to end through catalog purchase, housing/range premium, layer ration, heat and photoperiod/molt, health/withdrawal, hatchery-to-lay timing, nightly chores, egg/spent-hen/manure products, cull gates and settlement. Material gaps remain: natural HPAI is deliberately absent (operator-ordered only), the observation's daily egg figure is an advisory constant that ignores lay state, the prompt's 1.8 kg market-weight figure drifts from the shipped 2.0 kg curve, and there is no molt-window forecast field.

**Technical support:** partial. **Economic viability:** not established — no dispatcher probe was run (not authorized) and one seed does not prove flock profitability.

Evidence labels: **source-verified** for all findings below (direct reads of current `src/`, `lat.md/` and catalogs). Runtime dispatcher behavior **not re-probed**; historical `committed-artifact` probe outputs from earlier audits are not treated as proof of today's behavior.

## Stage map

| # | Stage | Doc | State |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | `stage-01-identity-catalog-acquisition.md` | works |
| 2 | Housing and siting | `stage-02-housing-siting.md` | works |
| 3 | Ration and nutrition | `stage-03-ration-nutrition.md` | works |
| 4 | Weather and thermal | `stage-04-weather-thermal.md` | works |
| 5 | Health and biosecurity | `stage-05-health-biosecurity.md` | partial |
| 6 | Breeding and lifecycle timing | `stage-06-breeding-lifecycle-timing.md` | works |
| 7 | Daily chores | `stage-07-daily-management-chores.md` | works |
| 8 | Products and grading | `stage-08-products-quality-grading.md` | partial |
| 9 | Sell/cull and price | `stage-09-sell-cull-price-by-quality.md` | works |
| 10 | Byproducts and manure | `stage-10-byproducts-manure.md` | works |
| 11 | Death and disease failure | `stage-11-death-disposal-disease-failure.md` | partial |
| 12 | Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | works (source) |

Findings: `findings-and-fixes.md`; method/limits: `verification.md`.
