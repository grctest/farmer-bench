# Path 3 — only timed interventions change composition

## Claim under test

Prompt §3.3: only real, recorded reproduction interventions may change herd composition.

## What the code does [SV]

- `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` / `#advanceHerdGestationForHerd` carry a fractional litter accumulator and set `bred` state; `#gestationLossProbability` is the Night-read sire/dam risk (`lat.md/livestock-systems.md#Genetics and breeding:17`).
- `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` charges and books a protocol; `#advanceReproductionNight` resolves timed AI at Night on the `breeding.conception` stream; `#transferEmbryo` stamps donor EPDs from the persisted genetics ledger. The parturition row at transfer is explicitly `forecastOnly:true` — `breeding.daysBred` advanced by the breeding system is the birth authority (`lat.md/livestock-systems.md#Advanced reproduction:99-103`).
- None of these systems imports `projectHerdStructure`, `selectMatings`, `replacementRate` or `survivorsAfterDays`. The genetics helpers are not tick inputs.
- `selectMatings`' only tool caller returns a recommendation envelope (`registry-livestock-depth.ts:236-240`); it does not call `breed`, `transferEmbryo` or mutate `herd.breeding`.

## Observed state changes / rejection codes / score effect

- No birth/cull/replacement from a projection. Real interventions post cash/ledger entries and timed state changes in the breeding/reproduction systems.
- No runtime tick probe was run; this is source-verified.

## Bottom line

**Guarded** (source-verified).
