# Dairy cow — agentic readiness (source-first audit)

**Overall verdict: Partially functional.** Technical support is broad but has two dual-authority drifts; economic viability is **not verifiable** from source alone.

## Recorded context

- **Seed:** `batch025-dairy` (fixed, recorded; no dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`animals.json`, `genetics.json`, `provisional.ts`), no live model provider.
- **Opening scenario:** custom farm, `buy_livestock` for `dairy_cow`, freestall/parlor + bulk tank; 4 phases/day, 365-day horizon.
- **Evidence:** source-verified throughout; no `runtime-probed` claims.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional |
| 2 Housing/siting/bulk tank | `stage-02-housing-siting.md` | Mostly functional |
| 3 Ration/nutrition (TMR) | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health/biosecurity/mastitis/HPAI | `stage-05-health-biosecurity.md` | Mostly functional |
| 6 Breeding/lifecycle/dry-off | `stage-06-breeding-lifecycle.md` | Partially functional |
| 7 Daily chores/milking | `stage-07-daily-chores.md` | Mostly functional |
| 8 Products/grading/pricing | `stage-08-products-grading.md` | Mostly functional |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Partially functional |
| 10 Manure/calf | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal/screen failure | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Top source-verified findings

- **DC-01 (Medium):** two dry-off authorities — `dairyDryOffDue` (day 245, used by the tick) and `advanceHerdGestation`'s `shouldDryOff` with default 0 (day 305). The 60-day dry period is advertised but one authority disagrees.
- **DC-02 (Medium):** two SCC discount tables coexist: authoritative settlement bands 100k/350–500k/750k (`calibrated-livestock.ts:143-148`) and a legacy `milkSccDiscountFactor` band 200/400/1000k (`dairy-operations.ts:568-574`, used in `livestock-depth.ts`).
- **DC-03 (Medium):** `cullClassForHerd` has no dairy-specific branch — no chronic-mastitis, failed-screen or 2190-day aged-cow cull; dairy falls to the default `open_cow` rule.

See `findings-and-fixes.md` and `verification.md`.
