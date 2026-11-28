# Sheep flock — agentic readiness (source-first re-audit, 2026-11-28)

**Overall verdict: Partially functional.** Technical support is broad and mostly live; economic viability is **not verifiable** from a source-only audit (no dispatcher probe was run).

## Recorded context

- **Seed:** `batch025-rerun-2026-11-28` (fixed, nominal; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`animals.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; flock acquired via `buy_livestock`; 4 phases/day, 365-day horizon (yearIndex 0 → 1).
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only where a dated prior output is referenced; no `runtime-probed` claims.
- No `bun test`, `lat check`, full check chain or live model provider was run.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional (SH-04) |
| 3 Ration/copper | `stage-03-ration-nutrition.md` | Mostly functional (SH-01) |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional (SH-05) |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | Mostly functional (SH-03) |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (SH-06) |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly functional (SH-05, SH-07) |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Mostly functional (SH-07, SH-08) |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Current findings (7)

SH-01 (Medium) sheep-mineral is a substitute not a required line; SH-03 (Low) brief's "150-day gestation" is stale `doe` data; SH-04 (Medium) no pre-purchase worst-siting brief; SH-05 (Low) strike/grade figures are prose-level; SH-06 (Low) FAMACHA/scrapie terminology unmapped; SH-07 (Low) lamb/wool price literals are catalog-derived; SH-08 (Medium) 2190-day lifespan advisory for culling.

## Now-fixed / resolved since prior audit

- **SH-02 (formerly High) — RESOLVED.** The copper pre-feed warning is now an unconditional observation alert: `observe-alerts.ts:1875-1895` detects a `mineral-mix` lot for a `sheep` herd and pushes a `domainAlert` naming `manage_livestock action=minerals` + sheep-mineral; `observe.ts:2287` imports and `:2377` calls `buildObservation` through this path. Evidence: **source-verified** (current file read); prior dated claim is **committed-artifact** only.
- Earlier "1-head purchase succeeds" and "housing cap bypass via `housingId`" claims remain **refuted** (`registry-livestock-sales.ts:1332`, `:1458-1485`).

No claim in this folder is `runtime-probed`. See `findings-and-fixes.md` and `verification.md`.
