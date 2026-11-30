# Beef cow-calf (`beef_cow_calf`) — agentic readiness re-audit (current source, 2026-11-28)

**Overall verdict: Partially functional.** Breeding, THI conception loss, gestation, routines, cull quoting and settlement are live; remaining findings are verification-limit items (in-run calving, dystocia, manure persistence) plus a missing pre-sale calf grade. Economic viability is not verifiable.

**Context** — Seed: none pinned (no fixed-seed dispatcher probe authorized → runtime **not re-probed**). Ruleset: shipped catalog/animals + calibration registry; no live model provider. Opening scenario: 6–40 bred cows on pasture with hay barn, hay+mineral ration, sire `beef-001`; 4 ticks/day, 365-day horizon. Evidence: **source-verified**. No `bun test`/`lat check`/check chain run.

Source arithmetic: 283-day gestation and 343-day calving interval fit a 365-day horizon (≈82/22 days slack) and span roughly three ~91-day phases — feasibility, not dispatcher success.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 4 finding(s) remain open; 4 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/acquisition | `stage-1-identity-acquisition.md` | Fully functional (source) |
| 2 Housing/siting | `stage-2-housing-siting.md` | Fully functional (source) |
| 3 Ration/nutrition | `stage-3-ration-nutrition.md` | Fully functional (source) |
| 4 Weather/thermal | `stage-4-weather-thermal.md` | Mostly (C-F1) |
| 5 Health/biosecurity | `stage-5-health-biosecurity.md` | Mostly (C-F3 limit) |
| 6 Breeding/lifecycle | `stage-6-breeding-lifecycle.md` | Mostly (C-F1/C-F2) |
| 7 Daily chores | `stage-7-daily-chores.md` | Fully functional (source) |
| 8 Products/grading | `stage-8-products-grading.md` | Mostly (C-F4) |
| 9 Wean/sell/cull | `stage-9-wean-sell-cull.md` | Fully functional (source) |
| 10 Manure | `stage-10-byproducts-manure.md` | Mostly (C-F5 limit) |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly (source) |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants.md` | Technical only |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


Renewal 2026-11-30: 4 open finding(s); 4 resolved since the prior audit. See `findings-and-fixes.md` and `verification.md`.
