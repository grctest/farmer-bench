# Stage 5 — Pathogen risk (dead-stock farmer)

**Stage verdict: Fully functional.** Disposal method and hygiene factors feed disease introduction, and no outlet sells deadstock.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Method affects predation/disease multipliers | `DISPOSAL_METHODS:130`, `predationIntroductionMultiplier:718` (`engine/predation.ts`) | source-verified | pass |
| Deaths enter movement/death history | `advancePredationNight:595` records death movements | source-verified | pass |
| Disease introduction consumes multiplier | `livestock-disease.ts#advanceHerdDisease` | source-verified | pass |
| No outlet sells deadstock | `livestockSaleGate` deadstock branch `engine/livestock-sale-gate.ts` (codes :52-54) | source-verified | pass |

## Complete trace

- **Public tools:** `manage_predation action=dispose`, `sell_product`, `cull_livestock`; `sellLivestockProduct` `tools/livestock/registry-livestock-sales.ts:357`.
- **Registration / availability:** `predationToolEntries:23`, `livestockToolEntries` `tools/livestock/livestock.ts:81`; sale tools gated by `availableToolsForState:715` (livestock domain).
- **Handler → engine:** `chooseDisposalMethod:519` selects method; `predationIntroductionMultiplier:718` scales hazard; `advanceHerdDisease` applies it.
- **Scheduler / Night caller:** `advancePredationNight:595`, `advanceHerdDisease` in Night passes.
- **Persisted state / invariants:** death movement rows; `assertPredationState`, `assertLivestock`.
- **Observation / alert:** predation/disposal alerts in `buildObservation:2702`.
- **Ledger / NAV:** no deadstock sale; cull/sale gate rejects with specific code (non-destructive).
- **Repeatability:** repeated cycles retain bounded death history.

No open finding at this stage.
