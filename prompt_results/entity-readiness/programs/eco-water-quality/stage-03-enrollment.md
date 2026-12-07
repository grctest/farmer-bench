# Stage 3: Enrollment

`ecosystemEnrollmentRecordForSeason` must persist one enrollment per field and season with the published 250c/acre fee and three-year term; duplicates and expired attempts must fail safely.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Season tool | `enroll_ecosystem_market_season` | `tools/registry/programs.ts:1013-1176` | source-verified |
| Catalog-contract tool | `enroll_ecosystem_market` | `tools/registry/advanced-systems.ts:1576-1702` | source-verified |
| Season term | forced `contractYears = 1` | `engine/ecosystem-markets.ts:408-415`, `36`, `68-75` | source-verified |
| Catalog term | 3 years | `engine/ecosystem-markets.ts:152-190`; catalog row | source-verified |
| Permanence | `min(program.permanence_years, contractYears)` -> 1 on the season path | `engine/ecosystem-markets.ts:188` | source-verified |
| Fee | 250c/acre * acres | `engine/ecosystem-markets.ts:121-126`; `tools/registry/programs.ts:1121-1151` | source-verified |
| Duplicate guard | season tool only | `tools/registry/programs.ts:1060-1078`; `engine/ecosystem-markets.ts:301-314` | source-verified |
| Stacking guard | season tool only, start-year compare | `tools/registry/programs.ts:1079-1095`; `engine/ecosystem-markets.ts:287-298` | source-verified |
| Expiry | `expireEcosystemRecordsForState` | `engine/ecosystem-markets.ts:666+` | source-verified |

## Trace
The season tool resolves the row, forces a 1-year contract, checks eligibility/duplicate/stacking, charges the fee and persists the record. Because `permanenceYears = min(3, 1) = 1`, the documented three-year permanence term is not represented on this path. The catalog-contract tool keeps 3 years but skips the duplicate and stacking guards, so it can charge for an unverifiable record.

## Gate classification
- Exposed: **partial** - two entries for one capability.
- Reachable/Executed: **pass**.
- Effective: **partial** - term and integrity depend on the chosen tool.
