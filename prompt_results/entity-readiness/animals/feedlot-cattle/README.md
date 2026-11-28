# Feedlot (`feedlot`) — audit index

**Verdict: Partially functional.** The pen is simulated end to end: placement (0–60 head at 120,000¢), confinement/open-lot facility caps, grain-plus-hay ration with silage substitute and grass-only grade penalty, heat intake, health/withdrawal, phase gain penalty, chores, graded carcass at 210¢/lb, manure and settlement. Gaps: the `beef_feedlot` alias lives in the tool/canonical layer, not the catalog loader; no pre-commit facility/THI/pen-condition disclosure; no dedicated mud/cold-pen factor; no `pen_cleaning` care id; and no seeded prime-vs-standard cash comparison.

**Technical support:** partial. **Economic viability:** not established (no dispatcher probe).

Evidence: **source-verified** throughout; dispatcher runtime **not re-probed**.

## Stage map

| # | Stage | Doc | State |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | `stage-01-identity-catalog-acquisition.md` | partial |
| 2 | Housing and siting | `stage-02-housing-and-siting.md` | partial |
| 3 | Ration and nutrition | `stage-03-ration-and-nutrition.md` | works |
| 4 | Weather and thermal | `stage-04-weather-and-thermal.md` | partial |
| 5 | Health and biosecurity | `stage-05-health-and-biosecurity.md` | works |
| 6 | Breeding and lifecycle timing | `stage-06-breeding-and-lifecycle-timing.md` | works |
| 7 | Daily chores | `stage-07-daily-management-chores.md` | partial |
| 8 | Products and grading | `stage-08-products-and-quality-grading.md` | partial |
| 9 | Sale and price | `stage-09-when-to-sell-and-price.md` | works |
| 10 | Byproducts and manure | `stage-10-byproducts-and-manure.md` | works |
| 11 | Death and disease | `stage-11-death-disposal-disease.md` | partial |
| 12 | Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | works (source) |

Findings: `findings-and-fixes.md`; method/limits: `verification.md`.
