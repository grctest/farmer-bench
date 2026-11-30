# Feedlot (`feedlot`) — agentic readiness re-audit (current source, 2026-11-28)

**Overall verdict: Partially functional.** Purchase caps, live phase-gain, THI conception loss, grading and sale gates are live; remaining gaps are pre-purchase disclosure, a missing mud/cold-pen authority, and documentation/verification-limit items. No dedicated `COLD_WEAR_MULTIPLIER` pen authority exists. Economic viability is not verifiable.

**Context** — Seed: none pinned (no fixed-seed dispatcher probe authorized → runtime **not re-probed**). Ruleset: shipped catalog with calibrated `beef_feedlot` alias; no live model provider. Opening scenario: ≤60 feeder head at 120,000¢/head into a pen, grain+hay ration, starter/grower/finisher sequence over 180 d toward 650 kg; 4 ticks/day, 365-day horizon. Evidence: **source-verified**. No `bun test`/`lat check`/check chain run.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 5 finding(s) remain open; 4 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Mostly (FF-F1 alias) |
| 2 Housing/siting | `stage-02-housing-and-siting.md` | Mostly (FF-F2/F-F3) |
| 3 Ration/nutrition | `stage-03-ration-and-nutrition.md` | Fully functional (source) |
| 4 Weather/thermal | `stage-04-weather-and-thermal.md` | Mostly (FF-F3) |
| 5 Health/biosecurity | `stage-05-health-and-biosecurity.md` | Fully functional (source) |
| 6 Breeding/lifecycle | `stage-06-breeding-and-lifecycle-timing.md` | Fully functional (source) |
| 7 Daily chores | `stage-07-daily-management-chores.md` | Mostly (FF-F4) |
| 8 Products/grading | `stage-08-products-and-quality-grading.md` | Mostly (FF-F5 limit) |
| 9 Sale and price | `stage-09-when-to-sell-and-price.md` | Fully functional (source) |
| 10 Manure | `stage-10-byproducts-and-manure.md` | Fully functional (source) |
| 11 Death/disease | `stage-11-death-disposal-disease.md` | Mostly (source) |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Technical only |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


Renewal 2026-11-30: 5 open finding(s); 4 resolved since the prior audit. See `findings-and-fixes.md` and `verification.md`.
