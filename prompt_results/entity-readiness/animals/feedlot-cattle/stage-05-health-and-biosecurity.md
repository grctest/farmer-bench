# Stage 5 — Health and biosecurity (feedlot)

Intent: treatments/withdrawal block carcass sale; disease and welfare live; vet fee settles.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Treatment/withdrawal | source-verified | `livestock-health.ts#recordTreatment:35`, `#withdrawalTicksRemaining:66`; `livestock-sale-gate.ts:360-376` blocks with specific code and remaining ticks. |
| Disease/welfare | source-verified | `advanceHerdDisease:151`, `herdWelfare:88` (pen condition aware). |
| Vet | source-verified | `registry-livestock-husbandry.ts#callVetLivestock:924`, fee via ledger. |
| Hidden withdrawal | source-verified (negative) | both sale handlers call `livestockSaleGate`; no live-sale bypass found. |

## Verdict
Withdrawal coverage live; no dispatcher probe.

## Fix / regression
Expose `withdrawalTicksRemaining` and `blockingTreatmentId` in pen observation. +: cleared withdrawal → sale allowed; −: active withdrawal → blocked, no cash.
