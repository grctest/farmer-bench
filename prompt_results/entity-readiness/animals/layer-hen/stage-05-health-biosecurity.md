# Stage 5 — Health and biosecurity (layer)

Intent: treatments persist, withdrawals block sales, disease progresses, HPAI depopulates with a 6.2-mile zone and state-derived indemnity.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Treatment + withdrawal | source-verified | `livestock-health.ts#recordTreatment:35`, `#withdrawalTicksRemaining:66`, `isWithdrawalActive:81`; sale gate `livestock-sale-gate.ts:142,360-376` blocks with specific code and `withdrawalTicksRemaining`. |
| Disease progression, welfare | source-verified | `livestock-disease.ts#advanceHerdDisease:151`; `livestock-welfare.ts#herdWelfare:88` (care-aware at `:142,161`). |
| Vet call reachable | source-verified | `registry-livestock-husbandry.ts#callVetLivestock:924`; fee settles through ledger (handler path). |
| HPAI zone + indemnity | source-verified | `calibrated-livestock.ts:406-408` `depopulate:true, controlZoneMiles:6.2`; `livestock-reportable.ts#orderStandstill:201-266` persists zone; `#insideControlZone:139-150`; `#depopulationPlan` computes `indemnityCents = valueRemoved * DEPOPULATION_INDEMNITY_RATE(0.5)` (`:377`); `registry-livestock-followups.ts#depopulateFollowup:501-593` removes herd and posts ledger once, ignoring caller `indemnityRate` (`:587-589`). |
| Natural HPAI draw | source-verified (negative) | `livestock-reportable.ts:134-137` explicitly states no natural poultry HPAI draw in `livestock-disease.ts` to preserve baselines; zone applies only after a real `report_disease` order. |

## Works
Withdrawal, depopulation and indemnity are state-derived and non-destructive on rejection.

## Broken / missing
HPAI is *not* a naturally occurring event in the seeded season; an agent that never calls `report_disease high_path_ai` will never face the catastrophe. That is a material drift from the prompt's "confirm it triggers depopulation" expectation.

## Fix
Add a low-probability seeded HPAI draw for poultry behind a ruleset flag, or document clearly that the control zone is operator-ordered only.

**Regression:** positive order → zone 6.2 mi, indemnity once; negative sale from inside zone → blocked by `livestockSaleGate`.
