# Dairy cow — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** Identity, 200000¢/head acquisition, lactation, TMR, breeding, mastitis/HPAI, component/SCC settlement, culling, manure and invariants are live at source. Six consistency gaps remain (three Medium authority drift, three Low doc/coverage). Economic viability **not verifiable** (no dispatcher probe authorized).

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`animals.json`, `genetics.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; herd via `buy_livestock`; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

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

## Current findings (6)

DC-01 (Medium) two dry-off authorities (245 vs 305); DC-02 (Medium) two SCC discount tables; DC-03 (Medium) no dairy-specific cull class; DC-04 (Low) `sire-dairy-001` EPD `_lb` naming drift; DC-05 (Medium) no pre-purchase bulk-tank/stall brief; DC-06 (Low) 42¢/lb and 25 units/day are catalog figures, not settlement literals.

## Verified current (no finding)

- `saleBlockedReason` is not a standalone helper; `dairy-operations.ts#milkAndBlock` owns `blockReason`.
- `woodLactationYieldLbPerDay`, `dairyDryOffDue`, `milkSccDiscountFactor`, `milkAndBlock` exist in their cited current owners.
- HPAI (`high_path_ai`) is a dairy-added pathogen feeding the 14-day milk hold (`livestock-disease.ts#DAIRY_ADDED_PATHOGENS`, `livestock-reportable.ts`).

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
