# Broiler (`broiler`) — agentic readiness re-audit (current source, 2026-11-28)

**Overall verdict: Partially functional.** Core grow-out, hatchery, chores and sale gates are live; remaining gaps are a phase-boundary documentation mismatch, a water-outage code, and an unprobed sale-only cash assertion. HPAI is now reachable via the natural draw. Economic viability is not verifiable.

**Context** — Seed: none pinned (no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**). Ruleset: shipped catalog; no live model provider. Opening scenario: empty farm, 300–2,500-chick batch via brooder→pen, starter/grower/finisher rations, 21-day incubator; 4 ticks/day, 365-day horizon. Evidence: **source-verified**; no `runtime-probed` claims. No `bun test`/`lat check`/check chain run.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 3 finding(s) remain open; 5 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional (source) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Fully functional (source) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Mostly (B-F3 doc drift) |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Fully functional (source) |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly (B-F2 HPAI) |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle-timing.md` | Fully functional (source) |
| 7 Daily chores | `stage-07-daily-management-chores.md` | Mostly (B-F4, B-F6) |
| 8 Products/grading | `stage-08-products-quality-grading.md` | Mostly (B-F1) |
| 9 Sale and price | `stage-09-sale-price-by-quality.md` | Fully functional (source) |
| 10 Manure | `stage-10-byproducts-manure.md` | Fully functional (source) |
| 11 Death/disease | `stage-11-death-disposal-disease-failure.md` | Mostly (B-F2) |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Technical only |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


Renewal 2026-11-30: 3 open finding(s); 5 resolved since the prior audit. See `findings-and-fixes.md` and `verification.md`.
