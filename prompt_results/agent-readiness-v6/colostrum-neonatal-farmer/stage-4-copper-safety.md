# Stage 4: Copper safety — colostrum-neonatal-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Sheep dosing from `mineral-mix` versus `sheep-mineral`, toxicity outcomes, vet cost, deaths, disease introduction and withdrawal gates.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Read-only risk | `assess_copper_risk` follow-up calls `assessCopperRisk` and returns `readOnly: true` with no mutation | source-verified |
| Product gate | `mineralsFollowup` accepts `mineral-mix` and `sheep-mineral`; cattle mix on sheep triggers poisoning | source-verified |
| Toxicity math | `assessCopperPoisoning`/`applyCopperPoisoning` derive deaths, health loss and cost | source-verified |
| Withdrawal | `COPPER_TOXICITY_WITHDRAWAL_DAYS` feeds `recordTreatment`/`withdrawalTicksRemaining` | source-verified |
| Sale gate | `matchingWithdrawalActive` and `livestockSaleGate` block affected products/outlets | source-verified |
| Ledger / NAV | Vet/death costs post through the treatment path; head loss reaches NAV | source-verified |
| Invariants | Treatment ids are unique and bounded | source-verified |

## Positive path

An agent reads copper risk before dosing, chooses `sheep-mineral` for lambs and avoids the toxicity withdrawal.

## Negative / guard path

Dosing sheep from `mineral-mix` causes the published toxicity outcome and blocks affected sales. Prior CN-F (no read-only assessment) is **closed**.

## Exact source citations

- src/farmbench/tools/livestock/registry-livestock-followups.ts#assess_copper_risk#copperRiskFollowup#mineralsFollowup
- src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning#applyCopperPoisoning#COPPER_TOXICITY_WITHDRAWAL_DAYS
- src/farmbench/engine/livestock-health.ts#recordTreatment#withdrawalTicksRemaining
- src/farmbench/engine/food-safety.ts#matchingWithdrawalActive
- src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate

## Evidence labels

**source-verified** for all rows; prior CN-F lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
