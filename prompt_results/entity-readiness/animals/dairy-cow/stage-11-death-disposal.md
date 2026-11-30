# Stage 11 — Death, disposal and disease failure (dairy cow, rerun3)

Verified current: dead/withdrawn/heat-blocked cows cannot become cash; disposal is priced; mastitis surge, HPAI hold and full tank dump are durable failures. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mortality/invariant rejection | `livestock-disease.ts#advanceHerdDisease`, `livestock-sale-gate.ts#livestockSaleGate`, `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Disposal cost | `predation.ts#DISPOSAL_METHODS`, `livestock-processing.ts` | source-verified | pass |
| HPAI durable hold | `livestock-reportable.ts#orderStandstill`, `calibrated-livestock.ts#dairyHpai` | source-verified | pass |
| Rollback after block | `livestockSaleGate` posts nothing on blocked sale | source-verified | pass |

## Full trace

- **Tool/action:** `manage_predation action:dispose`, `manage_livestock action:depopulate/report_disease`.
- **Handler:** removes head, charges disposal, stamps death; sale after death fails before posting.
- **Night:** mortality/disease/tank advance via tick.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 11 — Death, disposal and disease failure (dairy cow, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
