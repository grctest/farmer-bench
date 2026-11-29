# Fish pond / aquaculture — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** The bounded enterprise is live end to end (build → stock → Night tick → work order → harvest → sell → care). The formerly-High water-adequacy gap (FP-01) is **resolved**. Three Low/Medium gaps remain (labour binding, symbol/residue drift, no named disease model). Economic viability **not verifiable** (no dispatcher probe authorized).

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`provisional.ts` `fish-cents-per-lb`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; ponds built via `build_fish_pond`; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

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

## Current findings (3)

FP-02 (Medium) pond care charges 500¢ but binds no worker; FP-03 (Low) brief symbol names / residue seam drift; FP-04 (Low) no named pond disease/treatment model.

## Now-fixed / resolved since prior audit

- **FP-01 (formerly High) — RESOLVED.** `pondWaterDeliveredL` returns `demandL * (1 - droughtSeverity * 0.75)` when no wells/rights exist; `pondDroughtSeverity` reads `dailyWeather` (heat × dryness); shortage reaches health and mortality at Night. Prior "unconditional adequate water" claim is **historical/committed-artifact**. **source-verified**.
- Fish price is catalog-authoritative at **500¢/lb** (`animal-enterprises.ts#FISH_CENTS_PER_LB`, `fishProvisionalPrice`, `provisional.ts`); **no 180¢/lb path** exists. The prompt's High-finding condition is not triggered.

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
