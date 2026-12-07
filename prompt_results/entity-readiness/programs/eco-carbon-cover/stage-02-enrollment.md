# Stage 2: Enrollment

`ecosystemEnrollmentRecordForSeason` must persist one enrollment per field and season with the published fee and short-term contract; duplicate or expired attempts must fail safely.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Season tool | `enroll_ecosystem_market_season` (`programs`, `M/A/E`) | `tools/registry/programs.ts:1013-1176` |
| Catalog-contract tool | `enroll_ecosystem_market` (`ecosystem_markets`, `*`) | `tools/registry/advanced-systems.ts:1576-1702` |
| Registration | both in their ordered lists, unique names asserted | `tools/registry/advanced-systems.ts:2573`; `tools/registry/programs.ts:1010`; `tools/registry.ts:643-651` |
| Season record | `ecosystemEnrollmentRecordForSeason` forces `contractYears = 1` | `engine/ecosystem-markets.ts:408-415`, `36`, `68-75` |
| Catalog record | `ecosystemEnrollmentRecord` uses catalog `contract_years` (5) | `engine/ecosystem-markets.ts:152-190` |
| Fee | `ecosystemRegistryFeeCents` = fee/acre * acres | `engine/ecosystem-markets.ts:121-126`; posted `tools/registry/programs.ts:1121-1151` |
| Duplicate guard | `ecosystemEnrollmentDuplicate` (season tool only) | `engine/ecosystem-markets.ts:301-314`; `tools/registry/programs.ts:1060-1078` |
| Stacking guard | `ecosystemStackingConflict` (season tool only) | `engine/ecosystem-markets.ts:287-298`; `tools/registry/programs.ts:1079-1095` |
| Field/practice evidence | `ecosystemFieldPracticeEligible` | `engine/ecosystem-markets.ts:242-275`; `tools/registry/programs.ts:1047-1059` |
| Expiry | `expireEcosystemRecordsForState` | `engine/ecosystem-markets.ts:666+` |

## Trace
`enroll_ecosystem_market_season` resolves the catalog row, applies the one-season variant, checks field/practice eligibility, duplicate and stacking conflict, then persists a record with a 1-year term and charges the registry fee through the ledger. `enroll_ecosystem_market` resolves the same catalog row but uses the catalog 5-year term and checks only `no_field`/`unknown_field` (`advanced-systems.ts:1610-1619`): it never calls the duplicate or stacking guards. It then persists the record and charges the fee.

Two public tools therefore expose the same capability with different integrity. Because the verify path later rejects a stacked record (`PROGRAM_CONFLICT`), the catalog-contract tool can charge a non-refundable fee for a record that can never be verified.

Expiry exists (`ecosystemRecordExpired`, `expireEcosystemRecords`) but a duplicate attempt is guarded only by the season tool; the catalog tool can create two records for the same field-year.

## Gate classification
- Exposed: **partial** - two entries for one capability, violating "exactly one registry entry".
- Reachable/Executed: **pass**.
- Effective: **partial** - duplicate/conflict enforcement depends on which tool is used.
