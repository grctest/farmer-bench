# Carcass compounding and predation coupling

Covers `lat.md/livestock-systems.md#Predation and barn hygiene` (committed-artifact) against
source (source-verified).

## Compounding charge

`disposalCompoundCharge(daysLate)` (`src/farmbench/engine/livestock-husbandry.ts:1631`)
returns `min(cap, base × growth^late)` cents and an outbreak probability
`min(cap, perDay × late)`. It is exponential with a cap, so each missed deadline costs more
than the last until the cap. `DISPOSAL_COMPOUND_PATHOGEN` is `'enteric'`, the pathogen stamped
on the outbreak risk.

The Night advance posts only for unsettled death movements, is guarded by a persisted
single-writer set (`disposalCompoundedMovementIds`) against Night re-runs, and is gated by
`enableDisposalCompounding` on the run config: when off, the flat dispose path applies and
`disposalCompoundingPreview` publishes the would-be charge.

## Predation coupling

`predationIntroductionMultiplier` (`src/farmbench/engine/predation.ts:1032`) adds
`uncollected × 0.02` plus bedding/pest terms, scaled by the chosen disposal method's disease
factor. It feeds `advanceHerdDisease` through the predation seam. It returns exactly 1 when
`herd.predation` is undefined, i.e. when the agent never registered predation (see finding
K-2).

## Observed outcome

Leftover carcasses raise the disease hazard and the disposal fine while the seam exists; the compounding clock is visible in the preview even when compounding is off.
