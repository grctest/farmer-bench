# Dairy cow — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** Dry-off, SCC settlement, a dedicated dairy cull branch, heat-stress conception and welfare pricing are now unified at source; remaining gaps are a pre-purchase tank/stall brief, EPD/doc drift, and an advisory tank-temperature helper. Economic viability is not verifiable.

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`animals.json`, `genetics.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; herd via `buy_livestock`; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 4 finding(s) remain open; 5 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Mostly functional (DC-04) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional (DC-05) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional (DC-02) |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | Mostly functional (DC-01) |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly functional (DC-02, DC-06) |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Mostly functional (DC-03) |
| 10 Manure/calf | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Partially functional (DC-01/02) |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

4 finding(s) remain open in current source: DC-04 (LOW), DC-05 (MEDIUM), DC-06 (LOW), DC-07 (LOW). 5 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

## Verified current (no finding)

- `saleBlockedReason` is not a standalone helper; `dairy-operations.ts#milkAndBlock` owns `blockReason`.
- `woodLactationYieldLbPerDay`, `dairyDryOffDue`, `milkSccDiscountFactor`, `milkAndBlock` exist in their cited current owners.
- HPAI (`high_path_ai`) is a dairy-added pathogen feeding the 14-day milk hold (`livestock-disease.ts#DAIRY_ADDED_PATHOGENS`, `livestock-reportable.ts`).

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
