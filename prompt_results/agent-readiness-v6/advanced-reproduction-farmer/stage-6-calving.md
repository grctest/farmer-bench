# Stage 6 — Calving (Fully functional)

Assisted conceptions enter the normal gestation/birth path once, producing live births and colostrum reserves.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Executed | Pass | source-verified | `labor-system.ts#createLaborSystem`, `systems.ts#createStandardSystems` wire the Night reproduction pass |
| Effective | Pass | source-verified | `livestock-breeding.ts#advanceHerdGestation` with `BREEDING_WINDOWS`; `livestock-tick.ts#advanceHerdForTick`; `livestock-nutrition.ts#recordHerdBirth` |
| Durable | Pass | source-verified | breeding record `BREED-ET-` / sync conception sets status bred exactly once (`advanced-reproduction.ts:405`) |

## Trace

Night conception sets the recipient/sire breeding status to bred; the shared gestation pass advances it and `recordHerdBirth` books the calf, colostrum and value. Because conception flips `completed:true`, a protocol resolves once. No double-counting found in current source.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Assisted pregnancy enters shared gestation | source-verified | `engine/livestock-breeding.ts#advanceHerdGestation`, `engine/livestock-nutrition.ts#recordHerdBirth` |

No open finding at this stage. No runtime probe.
