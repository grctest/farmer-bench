# Swine herd — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** ASF/PRRS standstill, four-part ration, 114-day gestation, aged-sow cull and procedure-adjusted pricing are live; remaining gaps are a dedicated bought-in quarantine tool, siting disclosure, and alias/terminology drift. Economic viability is not verifiable.

- **Technical support:** supported with the listed Medium/Low gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`animals.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; herd acquired via `buy_livestock`; 4 phases/day, 365-day horizon (yearIndex 0 → 1).
- **Evidence classes:** **source-verified** by direct reads of current `src/` and `lat.md`; **committed-artifact** only for dated prior audit output used in now-fixed comparisons; **historical** for stale prior claims; no **runtime-probed** claims. No `bun test`, full check chain, or live provider was run.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 4 finding(s) remain open; 5 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Mostly functional (SW-02) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional (SW-04) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional (SW-06); SW-01 resolved |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | Mostly functional (SW-03, SW-05) |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (SW-07) |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly functional (SW-07) |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Fully functional |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Partially functional |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

4 finding(s) remain open in current source: SW-02 (LOW), SW-04 (MEDIUM), SW-05 (LOW), SW-06 (MEDIUM). 5 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

