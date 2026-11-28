# Broiler (`broiler`) — audit index

**Verdict: Partially functional.** The batch is simulated end to end: catalog placement (300–2,500), brooder/pen and housing caps, starter/grower/finisher rations with a 7-day switch penalty, heat intake, health/withdrawal, the shared 21-day hatchery seam, a 63-day grow-out to 3.5 kg, species chores, live/processing sale with state-derived grade, and manure settlement. Gaps: `live_sale_only` is only an advisory observation concept with no seeded no-daily-cash proof, natural HPAI is absent, the planning-doc phase boundaries (0–14/14–28/28–63) conflict with the engine's 21/42 cut-offs, no dedicated broiler care ids exist beyond species chores, the cull class reuses layer thresholds, and water restriction has no hard tool gate.

**Technical support:** partial. **Economic viability:** not established (no dispatcher probe; one seed insufficient).

Evidence: **source-verified** throughout. Dispatcher runtime **not re-probed** (no explicit authorization); historical committed artifacts are not current proof.

## Stage map

| # | Stage | Doc | State |
|---|---|---|---|
| 1 | Identity, catalog, acquisition | `stage-01-identity-catalog-acquisition.md` | works |
| 2 | Housing and siting | `stage-02-housing-siting.md` | works |
| 3 | Ration and nutrition | `stage-03-ration-nutrition.md` | partial (doc drift) |
| 4 | Weather and thermal | `stage-04-weather-thermal.md` | works |
| 5 | Health and biosecurity | `stage-05-health-biosecurity.md` | partial |
| 6 | Breeding and lifecycle timing | `stage-06-breeding-lifecycle-timing.md` | works |
| 7 | Daily chores | `stage-07-daily-management-chores.md` | partial |
| 8 | Products and grading | `stage-08-products-quality-grading.md` | partial |
| 9 | Sale and price | `stage-09-sale-price-by-quality.md` | works |
| 10 | Byproducts and manure | `stage-10-byproducts-manure.md` | works |
| 11 | Death and disease | `stage-11-death-disposal-disease-failure.md` | partial |
| 12 | Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | works (source) |

Findings: `findings-and-fixes.md`; method/limits: `verification.md`.
