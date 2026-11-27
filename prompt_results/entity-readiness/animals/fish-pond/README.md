# Fish pond / aquaculture — agentic readiness (source-first audit)

**Overall verdict: Partially functional.** The bounded enterprise loop is live; water demand is auto-satisfied without metered infrastructure, and care lacks worker binding. Economic viability **not verifiable** without runtime.

## Recorded context

- **Seed:** `batch025-fish` (fixed, recorded; no dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`provisional.ts` fish price 500¢/lb), no live model provider.
- **Opening scenario:** custom farm, up to 20 ponds at 400000¢/acre, stock within 500/acre; 4 phases/day, 365-day horizon.
- **Evidence:** source-verified throughout; no `runtime-probed` claims.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/acquisition (bounded enterprise) | `stage-01-identity-acquisition.md` | Fully functional |
| 2 Pond siting/water | `stage-02-siting-water.md` | Partially functional |
| 3 Feed/nutrition | `stage-03-feed-nutrition.md` | Mostly functional |
| 4 Water quality/weather/season chain | `stage-04-season-weather.md` | Mostly functional |
| 5 Health/mortality/biosecurity | `stage-05-health-mortality.md` | Mostly functional |
| 6 Lifecycle timing/work orders | `stage-06-lifecycle-timing.md` | Mostly functional |
| 7 Daily chores (`careForFishPond`) | `stage-07-daily-chores.md` | Partially functional |
| 8 Harvest execution/grading | `stage-08-harvest-grading.md` | Mostly functional |
| 9 Sell by grade/unsellable fish | `stage-09-sell-grade.md` | Mostly functional |
| 10 Byproducts/pond aftermath | `stage-10-byproducts.md` | Mostly functional |
| 11 Death/disposal/disease | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-repeatability.md` | Partially functional |

## Top source-verified findings

- **FP-01 (High):** `pondWaterDeliveredL` (`animal-enterprises.ts:365-403`) returns the **full demand** when a farm has no wells and no water rights, so a water shortfall can never occur in that default case. The 2000 L/acre/day requirement is real but only bites when metered infrastructure exists.
- **FP-02 (Medium):** `careForFishPond` (`:910-970`) charges 500¢ and stamps care but does **not** bind a qualified worker via `workerAvailable`, even though `CARE_TASK_SPECS.pond` exists.
- **FP-03 (Low):** symbol names differ from the brief (`POND_CAPITAL_CENTS_PER_ACRE`, `FISH_GRADE_MULTIPLIER`/`FISH_GRADE_MULTIPLIERS`); price is correctly catalog-authoritative at 500¢/lb with no 180¢/lb path.

See `findings-and-fixes.md` and `verification.md`.
