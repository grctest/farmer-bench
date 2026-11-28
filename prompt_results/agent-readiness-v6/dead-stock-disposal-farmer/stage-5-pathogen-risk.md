# Stage 5 — Pathogen risk (Fully functional)

Disposal method and hygiene change disease introduction, and no outlet sells deadstock.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `DISPOSAL_METHODS` carries `predationFactor`/`diseaseFactor` (`predation.ts:130`) |
| Effective | Pass | source-verified | `predationIntroductionMultiplier` (`predation.ts:416`), `advancePredationNight` and `advanceHerdDisease` (`livestock-disease.ts`) consume method |
| Durable | Pass | source-verified | deaths enter movement history (`kind:'death'`), which feeds disposal clocks; `checkLivestockSaleAllowed`/`livestockSaleGate` reject deadstock |

## Trace

`chooseDisposalMethod` stores `disposalMethod` on the herd's predation state; Night predation and disease passes read it via `DISPOSAL_METHODS[method].diseaseFactor`. Sale gates read live-herd state and cannot sell a carcass as a live animal. No current-source gap found in this stage.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Method affects pathogen risk | source-verified | `predation.ts:416,725` |
| Deadstock not sellable | source-verified | `engine/livestock-sale-gate.ts#livestockSaleGate` |

No open findings. No runtime probe.
