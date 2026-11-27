# Honey-bee colony — agentic readiness (source-first audit)

**Overall verdict: Partially functional.** Colony simulation is broad and live; worker binding and a few cited symbol owners differ from the brief. Economic viability **not verifiable** without runtime.

## Recorded context

- **Seed:** `batch025-bees` (fixed, recorded; no dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`animals.json`, `apiary/apiary.json`, `provisional.ts`), no live model provider.
- **Opening scenario:** custom farm, colonies established via `manage_bees establish`; 4 phases/day, 365-day horizon.
- **Evidence:** source-verified throughout; no `runtime-probed` claims.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/acquisition (`buy_livestock` redirect) | `stage-01-identity-acquisition.md` | Fully functional |
| 2 Apiary siting/housing | `stage-02-apiary-siting.md` | Mostly functional |
| 3 Ration/nutrition (syrup/winter) | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/foraging | `stage-04-weather-foraging.md` | Mostly functional |
| 5 Health/biosecurity (varroa/queen) | `stage-05-health-biosecurity.md` | Mostly functional |
| 6 Lifecycle/seasonal timing | `stage-06-lifecycle-timing.md` | Mostly functional |
| 7 Daily chores | `stage-07-daily-chores.md` | Partially functional |
| 8 Products/grading (honey) | `stage-08-products-grading.md` | Mostly functional |
| 9 Pollination contracts/crop sensitivity | `stage-09-pollination-contracts.md` | Mostly functional |
| 10 Harvest/sell/cull | `stage-10-harvest-sell-cull.md` | Mostly functional |
| 11 Byproducts/hive value | `stage-11-byproducts-hive-value.md` | Mostly functional |
| 12 Death/disposal/failure | `stage-12-death-disposal.md` | Mostly functional |
| 13 Profit/invariants/repeat | `stage-13-profit-repeatability.md` | Partially functional |

## Top source-verified findings

- **HB-01 (Medium):** `manage_bees` actions charge labour through bee-specific ledger postings (`registry-livestock-bees-actions.ts`, `registry-apiary-harvest.ts`) but do **not** bind a qualified worker via `workerAvailable`; `CARE_TASK_SPECS` has no bee tasks. Capacity is charged, not guaranteed.
- **HB-02 (Low):** `assertApiaryContracts` is owned by `state/invariants-livestock.ts:514` (called from `invariants.ts:140`), not `invariants.ts` as cited.
- **HB-03 (Medium):** `buy_livestock` rejects `bees` with generic `VALIDATION_ERROR` plus a reason (`registry-livestock-sales.ts:1419-1425`), not a dedicated code; redirection is real and non-destructive.

See `findings-and-fixes.md` and `verification.md`.
