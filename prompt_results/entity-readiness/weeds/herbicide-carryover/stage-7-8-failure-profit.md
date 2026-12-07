# Stages 7–8: Failure modes, invariants, repeatability and profit

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 7 — Failure modes and recovery

| Failure | Guard | Source | Recoverable |
|---|---|---|---|
| Plant into residual carryover | `PLANT_BACK_RESIDUE` with `requiredDays`/`elapsedDays`/`enablingTool: wait` | `field-work.ts:302-343` | yes, wait |
| Out-of-stage tool | `HOE_NON_ROW_CROP`, `CANOPY_CLOSED` | `application-constraints.ts:923-930`; `registry-work-order-activation.ts:860-905` | yes |
| Over-large weed for mechanical | `WEED_TOO_LARGE_FOR_MECHANICAL` | `application-constraints.ts:931-939` | yes, spray |
| Non-row-crop hoe | `HOE_NON_ROW_CROP` | `registry-work-order-activation.ts:860-871` | yes |
| Insufficient cash | order queues; charge at Night | `agronomy.ts:2156-2180` | partially |
| Blocked label | `LABEL_VIOLATION` | `field-work.ts:357` description / spray path | yes |
| Duplicate application | Only seedbank-threshold and plant-back gates; no per-product duplicate check | `registry-work-order-activation.ts:907-919` | partial |

Refusals return the unchanged input state. No destructive rejection was found. Note
that duplicate herbicide applications are not explicitly deduped at booking; the
plant-back wait is the practical brake.

## Stage 8 — Profit, invariants and repeatability

- Invariant: `assertFieldChemicalState` bounds carryover 0..1
  (`invariants.ts:624-642`).
- Cost: ladder/species charge settled once at Night (`agronomy.ts:770-812`, `2156-2169`).
- Value preserved: yield (`yield.ts:377`) and grade (`crop-completion.ts:832`) plus
  plant-back timing.
- Repeatability: the value persists across years, so a second season inherits the
  first season's residue.

**Technical result: supported.** **Economic result: not verifiable from source**;
not runtime-probed and no committed reconciliation exists.

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Plant-back refusal | `field-work.ts:302-343` | source-verified |
| Invariants | `invariants.ts:624-642` | source-verified |
| Settlement | `agronomy.ts:770-812`, `2156-2169` | source-verified |
| Economics | not run | none |
