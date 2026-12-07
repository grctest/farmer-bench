# Stage 10 — Interaction with the crop and enterprise served

**Question:** Do `terminate_cover`/`terminateIntercrop`/`applyFieldOperationCompletion` move cover state, biomass N, residue and the mulch bonus, and is the effect observable and persisted?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `terminate_cover` completion clears cover and calls `terminateIntercrop` | `src/farmbench/engine/crop-operations.ts:1558`; `applyCoverTermination` | source-verified | Pass |
| Intercrop termination banks N and residue | `terminateIntercrop` `src/farmbench/engine/intercropping.ts:432` (`applyNutrients`, residue + biomass×0.6) | source-verified | Pass |
| Mulch reduces residue and adds compaction | `crop-operations.ts:1947` | source-verified | Pass |
| Mulch-before-till earns +2.5% establishment on bonus crops | `src/farmbench/engine/crop-completion.ts:969` `mulchBeforeTill` | source-verified | Pass |
| Effect survives the tick | state fields `lastMulchYearIndex`, `intercrop.terminatedYearIndex` | source-verified | Pass |
| `buildObservation` reports before/after N and residue | `src/farmbench/engine/observe.ts` forage/field views | Partial — mulch notice is condition-only, no N delta | source-verified |

## Trace

`terminate_crop` → `createTerminateWorkOrder` (`registry-work-orders.ts:2430`) → order → completion → `applyCoverTermination` → `terminateIntercrop` → nutrient pool + residue → field persists → sowing reads `lastMulchYearIndex` for the bonus.

## Specifics and gaps

- `mulch` itself does not bank biomass N; only `terminate_cover` of an intercrop does. That matches the mechanics, but the prompt's "mulching earns its keep by terminating covers for biomass N" conflates the two operations.
- The mulch completion notice reports poor conditions, not an N/residue before/after delta.
