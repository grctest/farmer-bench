# Stage 9 - Rotation-aware planning

**Stage question:** Are `plantingRotationQuality`, `rotationDiversityIndex` and `rotationAcceptance` read before a planting is accepted, is a short interval or consecutive susceptible crop refused or penalised by the published factors, and can the agent see the penalty before committing?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass (penalise) / Partial (refuse) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Planting surfaces a short-interval warning with years-since and inoculum; it never blocks | `src/farmbench/tools/registry-work-order-planting.ts` (290-334) | source-verified | confirmed |
| Interval violations remain agent free will with a priced penalty | `field-history.ts#rotationAcceptance` (149-153, 198-205) | source-verified | confirmed |
| Strict refusal exists in the helper but no production caller passes `policy: 'strict'` | `#rotationAcceptance` (206-214); callers `#plantingRotationQuality` (671-678), `#rotationPenaltyForZoneHistory` (493-510) | source-verified | **FH-04** |
| The penalty reaches settlement through management quality | `agronomy.ts` (1992-2005) | source-verified | confirmed |
| The agent can read rotation pressure before planting | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (690-698); `field-history.ts#rotationDiversityAdvisory` (231-250) | source-verified | confirmed |
| Diversity index is published as an advisory with an empty-history basis marker | `#rotationDiversityAdvisory` (231-250), `#rotationDiversityIndex` (218-229) | source-verified | confirmed |

## Trace

Agent reads history/pressure → `plant_field` → warning path (never refuses) → stand plants → agronomy applies rotation penalties to management quality each tick → harvest extends the memory.

## Gaps

- **FH-04:** the strict rejection branch is unreachable, so "refused" is only a helper capability.
