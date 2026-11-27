# Stage 3 — Best time to engage (withdrawal windows)

**Stage verdict: Partially functional.** `herdWithdrawalActive`/`matchingWithdrawalActive` are live clocks derived from persisted `treatments`, visible through status tools and alerts. The documented calibrated bands (18–28 d injectable, 5–7 d feed, 72–96 h milk discard) are not the clocks the main treatment path writes; it uses fixed hard-coded ticks. A passing result cannot be backdated because the draw coordinate omits day/phase, but an early sale is blocked by withdrawal rather than by a test.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `herdWithdrawalActive` is a live clock on persisted treatments | source-verified | `food-safety.ts:54-62`; `recordTreatment` in `engine/livestock-health.ts:37-62` | PASS |
| Product-specific withdrawal is honoured in sale gates | source-verified | `matchingWithdrawalActive` (`food-safety.ts:70-90`), `livestock-sale-gate.ts:122-126`, `livestockProductGateBlock` (`registry-livestock-sales.ts:220-253`) | PASS |
| Agent can see withdrawal countdown | source-verified | `w3-read-tools.ts:392-405` (`ticksRemaining`, per-treatment); `observe-alerts.ts:1278-1281` | PASS |
| Calibrated 18–28 d / 5–7 d / 72–96 h bands drive the live treatment clock | source-verified | `engine/calibrated-livestock.ts:400-431` (band constants + helpers) exist but main table `engine/livestock-husbandry.ts:774-831` (`TREATMENT_PRODUCT_RULES`) uses fixed ticks (mastitis 96, antibiotic-la 72, antibiotic 48) | **FAIL (FSL-08)** |
| Early test cannot be backdated to a passing day | source-verified | `residueTestOutcome` coordinate uses seed/product/lot only (`food-safety.ts:147-162`); withdrawal raises risk to 0.65 (`:111,140-142`) | PASS (deterministic, day-free) |
| Integer window values advance through `runTick` | source-verified | `tick.ts:80-105` advances `clock.ticks`; `withdrawalTicks` validated safe integer at `livestock-health.ts:47` and `registry-livestock-husbandry.ts:1034-1035` | PASS |

## Full trace

- **Public tool/action + exact schema.** `get_food_safety_status` / `get_residue_status` (read, phase `*`, fallback schemas with `herdId`, `lotId`, `productId`); `manage_livestock action:treat` (phase `M/A/E`, generated schema admits `product`, `withdrawalTicks`, `doseMlPerHead`, `route`, `herdId`); `run_herd_diagnostic`, `manage_bees action:treat` for apiary withdrawal.
- **Registration / availability predicate.** `manage_livestock` registered in `tools/livestock/livestock.ts` via `livestockToolEntries` (`registry.ts:179`); read tools as in stage 1. `sell_product` gated by livestock domain (`registry.ts:493-516`).
- **Handler.** Treatment handler `applyTreatment` path in `engine/livestock-husbandry.ts:859-1023` sets `withdrawalTicks`; tool dispatch at `registry-livestock-husbandry.ts:971,1030-1090`. Honey: `registry-livestock-bees-actions.ts:518-588` sets `honeyWithdrawalUntilTick = clock.ticks + (treatmentDays + post-withdrawal days) * 4`.
- **Engine mutation.** `recordTreatment` writes `startedTick`/`withdrawalTicks` on `herd.treatments` (`livestock-health.ts:37-62`); apiary writes `honeyWithdrawalUntilTick` (`registry-livestock-bees-actions.ts:520`). Withdrawal is a derived comparison, never a stored boolean.
- **Scheduler/Night caller.** No lab scheduler. Withdrawal clock advances only via `clock.ticks` in `runTick` (`tick.ts:95-101`). Apiary system runs each tick (`tick.ts:33`, `systems.ts`).
- **Persisted state + invariants.** `HerdState.treatments` and `ApiaryState.honeyWithdrawalUntilTick` persisted; apiary tick checked as safe non-negative integer (`invariants-livestock.ts:324-326`); no invariant validates treatment `withdrawalTicks` bounds or the calibrated band membership.
- **Observation/alert.** `get_food_safety_status` withdrawal block (`w3-read-tools.ts:392-405`); alert `withdrawal:<herdId>` with enabling tool `get_herd_status` (`observe-alerts.ts:1278-1281`); `get_apiary_quality` withdrawal readout (`observe-views.ts:1750-1752,1827-1829`).
- **Ledger/NAV settlement.** Treatment fee posting derives cash from ledger (`CHANGELOG.md:23`); no test fee. Withdrawal itself posts no money.
- **Evidence class:** all **source-verified**; no runtime probe.

## Findings

- **FSL-08 (Medium)** — documented calibrated withdrawal windows are not the live treatment clock. See `findings-and-fixes.md`.
