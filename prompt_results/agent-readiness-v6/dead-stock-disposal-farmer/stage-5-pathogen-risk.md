# Stage 5 — Pathogen risk (partially functional)

Disposal method choice and compounding both feed real disease pressure, and deadstock is refused by the authoritative sale gate; only the predation path stamps the method into the shared disease multiplier.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `chooseDisposalMethod`, `predationIntroductionMultiplier` (`predation.ts:519,718`); `DISPOSAL_COMPOUND_PATHOGEN` (`livestock-husbandry.ts:1413`) |
| Reachable | Pass | source-verified | method stored on the predation seam; compounding disease written directly on `herd.disease` |
| Executed | Pass | source-verified | `advancePredationNight` `predation.ts:595` has a live Night caller `src/farmbench/engine/labor-system.ts:696`; `advanceHerdDisease` consumes the multiplier per `lat.md/livestock-systems.md#Predation and barn hygiene` |
| Effective | Pass | source-verified | `DISPOSAL_METHODS` disease factors 0.75/0.85/1; compounding outbreak `enteric` at up to 25%/night |
| Observable | Partial | source-verified | disease state is published; method-specific risk is not projected as an explicit readout |
| Settled | Pass | source-verified | disease/quarantine state persisted on herd |
| Repeatable | Pass | source-verified | seeded on `disposal.avian` and `predation` streams |

## Trace

`predationIntroductionMultiplier(herd)` returns `DISPOSAL_METHODS[method].diseaseFactor` (default 1) and feeds the existing disease-introduction path in `livestock-disease.ts#advanceHerdDisease` (design doc). `advancePredationNight` caps events at 24 and records kills as `death` movements so the disposal clock sees them. Compounding writes `enteric` disease only when the herd is currently clean, so it cannot overwrite an existing outbreak.

Deadstock sale rejection: `livestockSaleGate` returns `DEADSTOCK_NOT_SALEABLE` with `enablingTool:'manage_livestock action:depopulate'` when any in-scope individual has `status==='dead' || healthStatus==='dead'`. The gate returns before any cash/inventory change.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Method affects disease multiplier | source-verified | `predation.ts#predationIntroductionMultiplier` :718, `DISPOSAL_METHODS` :130 |
| Compounding outbreak on isolated stream | source-verified | `livestock-husbandry.ts#advanceDisposalCompounding` :~1550 |
| Deadstock cannot be sold | source-verified | `livestock-sale-gate.ts#livestockSaleGate` `DEADSTOCK_NOT_SALEABLE` |

No finding at this stage. No runtime probe.
