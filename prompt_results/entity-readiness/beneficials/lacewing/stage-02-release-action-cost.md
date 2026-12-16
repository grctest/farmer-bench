# Stage 2 - Release action and cost

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `release_beneficials` in `src/farmbench/tools/registry/field-work.ts`, M/A/E | source-verified | pass |
| Reachable | Target-guild check (`beneficialTargetsCrop`) before a ledger write | source-verified | pass |
| Executed | `releaseBeneficials` charges 2,200c x acres, writes a dated 35-day release | source-verified | pass |
| Effective | `beneficial:lacewing` input lot exists in `bee_supply.json` and is decremented when present | source-verified (row per prompt note) | pass |
| Observable | Returns `releaseId`, `lotId`, `provenanceId`, `priceBasis` | source-verified | pass |
| Settled | Rejected release posts nothing; same-day duplicate rejected | source-verified | pass |

**Verdict.** Partial (Low): per-acre charge vs per-each lot price remains unreconciled.
