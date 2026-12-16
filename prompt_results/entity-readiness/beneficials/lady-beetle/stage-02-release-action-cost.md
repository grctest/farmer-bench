# Stage 2 - Release action and cost

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `release_beneficials` at `src/farmbench/tools/registry/field-work.ts` order ~16.x, phase M/A/E, domain field_work | source-verified | pass |
| Reachable | Field must have a crop whose guild is targeted (`beneficialTargetsCrop`), else refused before a ledger write | source-verified | pass |
| Executed | `src/farmbench/engine/beneficials.ts#releaseBeneficials` charges the per-acre band and stores a capped dated record | source-verified | pass |
| Effective | Matching input lot `beneficial:<id>` is decremented when present | source-verified | pass |
| Observable | Handler returns `releaseId`, `lotId`, `provenanceId`, `priceBasis: 'per_acre'` and charged acres | source-verified | pass |
| Settled | Rejected release posts no cash or inventory (guards run first); same-day duplicate rejected | source-verified | pass |

**Verdict.** Partial (Low): the per-acre band is charged while the input lot price is per-each (caveat from the prompt, `findings-and-fixes.md` BEN-L1).
