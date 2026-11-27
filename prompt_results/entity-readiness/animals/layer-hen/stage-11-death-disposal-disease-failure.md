# Stage 11 — Death, disposal and disease failure (layer)

Intent: mortality removes birds; HPAI depopulation removes the herd, applies zone, pays once; invariants block double sale.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Mortality removes head | source-verified | `advanceHerdForTick:663` mortality path; `calibrated-livestock.ts layer.dailyMortalityRate=0.0002`. |
| Depopulation + zone + indemnity | source-verified | stage 5 chain: `orderStandstill:201` → `depopulationPlan:377` → `depopulateFollowup:501-593` (herd splice, ledger once). |
| Invariants | source-verified | `engine/state/invariants.ts#assertStateInvariants:104`; sale gate `livestock-sale-gate.ts:274+` blocks zoned/withdrawn herds. |
| Rejection codes non-destructive | source-verified | `buyLivestock`/sale handlers return `{state, code, data}` without mutation on rejection. |

## Works
Dead/depopulated birds are removed from inventory and cannot be sold twice through the state-derived gates.

## Broken / missing
As in stage 5, natural HPAI is absent, so the catastrophic path is only reachable via an explicit operator `report_disease` order. No dispatcher probe run.

## Fix
Document the operator-ordered nature in `lat.md/livestock-systems.md`, or add a seeded low-probability draw.

**Regression:** positive HPAI order → herd removed, 6.2 mi zone, one indemnity; negative second sale attempt → blocked by sale gate.
