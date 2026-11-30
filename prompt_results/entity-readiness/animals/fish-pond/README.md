# Fish pond / aquaculture — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Mostly functional.** Drought water delivery, worker-bound pond care and catalog-authoritative pricing are live; only two Low documentation/model gaps remain (symbol-name drift and no named pond disease model). Economic viability is not verifiable.

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`provisional.ts` `fish-cents-per-lb`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; ponds built via `build_fish_pond`; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Mostly functional**. 2 finding(s) remain open; 4 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/acquisition | `stage-01-identity-acquisition.md` | Fully functional |
| 2 Siting/water | `stage-02-siting-water.md` | Mostly functional (FP-01 resolved) |
| 3 Feed/nutrition | `stage-03-feed-nutrition.md` | Mostly functional |
| 4 Season/weather | `stage-04-season-weather.md` | Mostly functional |
| 5 Health/mortality | `stage-05-health-mortality.md` | Mostly functional (FP-04) |
| 6 Lifecycle timing | `stage-06-lifecycle-timing.md` | Mostly functional |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (FP-02) |
| 8 Harvest/grading | `stage-08-harvest-grading.md` | Mostly functional |
| 9 Sell/grade/unsellable | `stage-09-sell-grade.md` | Mostly functional (FP-03) |
| 10 Byproducts | `stage-10-byproducts.md` | Mostly functional (FP-03) |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/repeatability | `stage-12-profit-repeatability.md` | Partially functional |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

2 finding(s) remain open in current source: FP-03 (LOW), FP-04 (LOW). 4 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

