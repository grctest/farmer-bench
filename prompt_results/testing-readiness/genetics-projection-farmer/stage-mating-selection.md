# Stage: mating selection

Traces `selectMatings` through the genetics tool.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | Genetics action of `manage_livestock_depth` / genetics status (`registry-livestock-depth.ts:977-1003`). | source-verified |
| Reachable | Yes | Requires sire and dam candidates (`registry-livestock-depth.ts:992-994`). | source-verified |
| Executed | Yes | `selectMatings` (`livestock-genetics.ts:298-356`). | source-verified |
| Effective | Advisory only | Returns `MatingRecommendation[]`; no state write (`registry-livestock-depth.ts:995-1002`). | source-verified |
| Observable / recoverable | Yes | Recommendations include `accepted`, `reasons`, `inbreedingPct` (`livestock-genetics.ts:336-344`). | source-verified |
| Settled / durable | N/A | Writes nothing. | source-verified |
| Repeatable / economical | Yes | Deterministic sort and slice (`347-355`). | source-verified |

## Trace

- **Handler:** `matingRecommendations` (`registry-livestock-depth.ts:977-1003`).
- **Candidate authority:** caller EPDs are discarded; catalog reference animals are the only EPD authority (`1005-1019`).
- **Inbreeding resolution:** `sire.inbreedingPct ?? dam.inbreedingPct ?? input.inbreedingForPair?.(sireId, damId) ?? inbreedingCoefficient(ancestors)` (`livestock-genetics.ts:322-326`).

## Result

This is advisory: no birth, cull or replacement is posted. **Stage functional as advisory.** The inbreeding resolution order is a correctness bug (finding GPF-1, Medium): the pair coefficient is the most relevant value but is consulted last, and is skipped entirely when either candidate has an individual percentage.
