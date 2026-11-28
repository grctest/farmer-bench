# Stage 2 — Enrollment

Verifies one record per field/season, published fee, safe duplicates.

| Claim | Evidence | Class |
|---|---|---|
| Live tool | `tools/registry/programs.ts#enroll_ecosystem_market_season:774-903` domain `programs`, phase M/A/E | source-verified |
| Field/acres/evidence gate | `ecosystemFieldPracticeEligible` (`ecosystem-markets.ts:211-244`) checks field existence, acres ≤ field acres, filed actions | source-verified |
| Record persisted | `ecosystemEnrollmentRecordForSeason` → `state.ecosystemMarkets.records` (`:823-893`) | source-verified |
| Fee posted once | `registryFeeCents` from catalog → `postLedgerEntry(professional_fees/cash)` (`:849-879`) | source-verified |
| Duplicate/expiry | `cancel_ecosystem_enrollment` returns `ALREADY_SETTLED`; `ecosystemRecordExpired`/`expireEcosystemRecords` (`:433-469`) | source-verified |
| Specific practice code absent | no `ecosystemPracticeEligible` call in live handler — EC-01 | source-verified |

**Trace:** tool → eligibility → record → fee ledger → NAV. Rejections return unchanged state.
**Verdict:** PARTIAL — EC-01.
