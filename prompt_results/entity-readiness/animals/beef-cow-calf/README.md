# Beef cow-calf (`beef_cow_calf`) — audit index

**Verdict: Partially functional.** The herd is simulated end to end: acquisition (6–40 head at 150,000¢), pasture/hay-barn housing caps and grazing rotation, hay-plus-mineral ration, breeding windows and 283-day gestation with EPD-driven genetics, colostrum/dystocia health, seasonal chores, calf and cull-cow products with state-derived grades, manure, and settlement. Gaps: no dedicated THI→conception/early-embryonic-loss constant, no seeded proof that a cow bred early enough calves inside 365 days, dystocia assistance consequences not runtime-probed, calf/cull grades not exposed in observation, and pasture-vs-barn manure flows not pinned by a tick assertion.

**Technical support:** partial. **Economic viability:** not established (no dispatcher probe).

Evidence: **source-verified** throughout; dispatcher runtime **not re-probed**. Source arithmetic does show a 283-day gestation and 343-day calving interval fit a 365-day horizon (≈82 and 22 days slack) and span roughly three ~91-day phases.

## Stage map

| # | Stage | Doc | State |
|---|---|---|---|
| 1 | Identity, acquisition | `stage-1-identity-acquisition.md` | works |
| 2 | Housing and siting | `stage-2-housing-siting.md` | works |
| 3 | Ration and nutrition | `stage-3-ration-nutrition.md` | works |
| 4 | Weather and thermal | `stage-4-weather-thermal.md` | partial |
| 5 | Health and biosecurity | `stage-5-health-biosecurity.md` | partial |
| 6 | Breeding and lifecycle | `stage-6-breeding-lifecycle.md` | partial |
| 7 | Daily chores | `stage-7-daily-chores.md` | works |
| 8 | Products and grading | `stage-8-products-grading.md` | partial |
| 9 | Wean, sell, cull | `stage-9-wean-sell-cull.md` | works |
| 10 | Byproducts and manure | `stage-10-byproducts-manure.md` | partial |
| 11 | Death and disposal | `stage-11-death-disposal.md` | partial |
| 12 | Profit, invariants, repeatability | `stage-12-profit-invariants.md` | works (source) |

Findings: `findings-and-fixes.md`; method/limits: `verification.md`.
