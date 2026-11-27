# Stage 5 — Health and biosecurity (broiler)

Intent: treatment/withdrawal, disease progression, welfare and HPAI depopulation with 6.2-mile zone and once-only indemnity.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Treatment/withdrawal | source-verified | `livestock-health.ts#recordTreatment:35`, `#withdrawalTicksRemaining:66`, `isWithdrawalActive:81`; `livestock-sale-gate.ts:142,360-376` blocks active withdrawals. |
| Disease/welfare | source-verified | `advanceHerdDisease:151`, `herdWelfare:88`. |
| Vet call | source-verified | `registry-livestock-husbandry.ts#callVetLivestock:924`, fee through ledger. |
| HPAI zone/indemnity | source-verified | `calibrated-livestock.ts:406-408` (`controlZoneMiles:6.2`, `depopulate:true`); `orderStandstill:201-266`; `insideControlZone:139-150`; `depopulationPlan:377`; `depopulateFollowup:501-593` posts indemnity exactly once and ignores caller `indemnityRate` (`:587-589`). |
| Natural HPAI draw | source-verified (negative) | `livestock-reportable.ts:134-137` — no natural poultry HPAI draw, to preserve baselines. |

## Verdict
Policy is live when operator-ordered; not naturally triggered in a seeded season.

## Fix / regression
Document operator-only HPAI or add a seeded draw. +: order → zone + once indemnity; −: withdrawn batch cannot ship as premium carcass.
