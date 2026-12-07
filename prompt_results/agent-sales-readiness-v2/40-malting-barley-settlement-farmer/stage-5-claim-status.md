# Stage 5 - Claim status

Does `maltingContractClaimStatus` gate the claim with a reason the agent can read?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helper | `src/farmbench/engine/specialty-contracts.ts:461-514` | source-verified |
| Live caller | `src/farmbench/tools/registry/markets-specialty.ts:1450-1464` | source-verified |
| Missing spec | `missingSpec: true`, `specsMet: null`, reason (`specialty-contracts.ts:466-477`) | source-verified |
| Rejection codes | `MALTING_SPEC_REQUIRED` (`markets-specialty.ts:1426-1448`, `:1476-1502`) | source-verified |
| Reason surfaced | included in the error payload | source-verified |
| Enabling tool | `get_specialty_terms` in the error payload | source-verified |
| Caller spec args | echoed in `ignoredArgs` (`markets-specialty.ts:1420-1424`) | source-verified |

## Trace

The claim validates presence of protein, moisture and germination first; absent spec returns `missingSpec` and the handler refuses before pricing. Otherwise it checks DON/Fusarium, protein band, moisture and germination in that order, returning a human-readable `reason` on the first failure. The handler uses `claim.specsMet === true` plus the harvested grade, cumulative quality and identity gates to decide the price.

## Result

Functional. The gate reason is readable, specific and paired with the enabling tool.
