# Broiler — individual-entity audit index

Entity: `broiler` ("Broiler"). Persona: AI agent running a fixed-seed 365-day season with one broiler batch.

- Verdict: **Partially functional** (technical support present; economic viability not established by a source-only audit).
- Evidence: source-verified direct reads; pure-helper `bun -e` probes only; **no dispatcher probe executed** (no operator authorization). Evidence classes: source-verified, runtime-probed (pure helper), not re-probed.
- Docs read: all non-test `lat.md/*.md` (esp. `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `catalog*.md`, `weather.md`, `scheduler.md`, `tool-*.md`, implementation map files), root `README.md`, `CHANGELOG.md`.

## Stages

| # | Stage | Doc | Summary |
|---|---|---|---|
| 1 | Identity/acquisition | [stage-01](stage-01-identity-catalog-acquisition.md) | 300–2,500 enforced at buy; 400¢/head; distinct from layer. |
| 2 | Housing/siting | [stage-02](stage-02-housing-siting.md) | Brooder/pen caps live; no egg premium for broilers. |
| 3 | Ration/nutrition | [stage-03](stage-03-ration-nutrition.md) | Engine phases 21/42 d authoritative; planning doc 14/28 stale. |
| 4 | Weather/thermal | [stage-04](stage-04-weather-thermal.md) | Heat intake live; thermal effect reaches gain. |
| 5 | Health/biosecurity | [stage-05](stage-05-health-biosecurity.md) | Withdrawal/depopulation live; HPAI operator-ordered. |
| 6 | Lifecycle timing | [stage-06](stage-06-breeding-lifecycle-timing.md) | 21-day hatchery seam shared; 3.5 kg @ 63 d verified. |
| 7 | Daily chores | [stage-07](stage-07-daily-management-chores.md) | Care/routine tasks capacity-bound. |
| 8 | Products/grading | [stage-08](stage-08-products-quality-grading.md) | `live_sale_only` value at sale, no daily accrual. |
| 9 | Sale/price | [stage-09](stage-09-sale-price-by-quality.md) | 130¢/lb at graded sale; gate from state. |
| 10 | Manure | [stage-10](stage-10-byproducts-manure.md) | 0.03 kg/head/day via tick. |
| 11 | Death/disposal | [stage-11](stage-11-death-disposal-disease-failure.md) | Mortality/HPAI removal and once-only indemnity. |
| 12 | Profit/invariants | [stage-12](stage-12-profit-invariants-repeatability.md) | Settlement primitives live; no 365-day probe. |

- [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
