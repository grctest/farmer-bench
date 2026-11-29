# Stage 11 — Death, disposal and disease failure (swine, rerun3)

Verified current: mortality removes stock, disposal is a priced work path, and the ledger/invariants reject receivables for dead/quarantined animals. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mortality removes animal | `livestock-disease.ts#advanceHerdDisease`, `livestock-cohorts.ts` cohort mortality | source-verified | pass |
| Disposal cost | `predation.ts#DISPOSAL_METHODS`, `livestock-processing.ts` disposal paths | source-verified | pass |
| Ledger/invariant rejection | `livestock-sale-gate.ts#livestockSaleGate`, `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Reportable failure durable | `livestock-reportable.ts#orderStandstill` persists deadline/radius | source-verified | pass |

## Full trace

- **Tool/action:** `manage_predation action:dispose`, `manage_livestock action:depopulate`.
- **Handler:** charges disposal, removes head/cohort, stamps death movement.
- **Night caller:** mortality and disease roll in `advanceHerdForTick`/`advanceHerdDisease`.
- **Rollback:** sale after death fails at `livestockSaleGate` before any posting.

## Findings / now-fixed

- No current finding. SW-01's durable standstill failure is now source-verified (resolved).
