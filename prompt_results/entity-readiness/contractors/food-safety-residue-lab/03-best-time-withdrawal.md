# Stage 3 — Best time to engage: withdrawal windows

**Stage verdict:** Partially functional.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_food_safety_status` exposes per-herd `withdrawal {active, ticksRemaining, blockingTreatmentId, treatments[]}` and per-lot `holdActive`/`holdUntilTick` (`w3-read-tools.ts:420-466`). `HerdDetailView` and observation expose `withdrawalClocks` (`observe-views.ts:6103`). |
| Reachable | Pass | `get_food_safety_status` is `phase:'*'`, read-only, no predicate. |
| Executed | Pass | `herdWithdrawalActive` is `startedTick + withdrawalTicks > currentTick` (`food-safety.ts:59`), and `checkLivestockSaleAllowed` uses `withdrawalTicksRemaining` (`livestock-health.ts`). `runTick` advances `clock` every phase (`tick.ts:83`), so clocks drain live. |
| Effective | Partial | `run_residue_test` refuses the screen while any source herd is in withdrawal (`residueLabGate`, `food-safety-residue-lab.ts:142-178`), and retry after lapse is allowed. But no withdrawal-backed `RESIDUE` outcome can be produced because the handler passes `withdrawalActive:false` (**LAB-H1**). |
| Observable / recoverable | Pass | `withdrawalCause` gives `treatmentId`, `product`, `ticksRemaining`, `daysRemaining`, `herdId` and `enablingTool: manage_livestock action:inspect`. |
| Settled / durable | Pass | Ticks are integers; `Math.ceil(ticksRemaining/4)` converts to days; records survive ticks and the year boundary (`clock.ticks` monotonic). |
| Repeatable / economical | Pass (static) | A second treatment re-arms the clock; the lab gate re-evaluates state each call. |

## Window arithmetic (source-verified)

- `ANTIBIOTIC_WITHDRAWAL_DAYS` (`calibrated-livestock.ts:623`):
  injectable 18–28 days; medicated feed 5–7 days; milk discard 72–96 hours.
- `TREATMENT_PRODUCT_RULES` (`livestock-husbandry.ts:1042`) uses ticks at 4 phases/day:
  `mastitis-antibiotic` 96 ticks (24 d), `antibiotic-la` 72 (18 d), `antibiotic` 48
  (12 d), `controlled-sedative` 120 (30 d, overdose ×1.5), `wormer` 48 (12 d),
  `footbath-cu` 0.
- `manage_dairy action=treat_mastitis` posts `milkDiscardMaxHours/24*4 = 16` ticks
  (4 d) (`animal-care.ts:2204`).
- `runTick` advances the clock `advancePhase`; `assertStateInvariants` runs on every
  validated tick.

## Why a correct agent still cannot rely on a positive screen

`residueLabGate` blocks the test during an active withdrawal, so the earliest legal
screen is after the clock lapses. At that point `herdWithdrawalActive` is false, and
`residueTestOutcome` is called with `withdrawalActive:false` (`:279`), so `residueRisk`
is 0 and the result is always `OK` for a traceable lot. The "early test cannot be
backdated" requirement holds (the gate refuses before drawing), but the claimed
withdrawal-backed `RESIDUE` draw does not exist (LAB-H1).

## Findings

- **LAB-H1** (High).
