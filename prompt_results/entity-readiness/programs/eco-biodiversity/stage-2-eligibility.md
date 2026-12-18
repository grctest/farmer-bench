# Stage 2: Eligibility

Verdict: **Fully functional** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `ecosystemPracticeEligible(program, cropId, practice)` is called by `ecosystemEnrollmentRecord`; both enrollment tools expose `programId`, `cropId`, `practice`, `acres`, `fieldId` | `ecosystem-markets.ts:143-154`; `advanced-systems.ts:2046-2052`; `programs.ts:1515-1528` | source-verified |
| Reachable | A real field with enough acres is required; `ecosystemFieldPracticeEligible` checks `no_field`/`unknown_field`/`acres_exceed_field` before any fee | `ecosystem-markets.ts:278-312`; `advanced-systems.ts:2060-2086`; `programs.ts:1540-1572` | source-verified |
| Executed | Exact equality `program.practice === practice` plus membership in `program.eligible_crop_ids` | `ecosystem-markets.ts:148-153` | source-verified |
| Effective | `nutrient_management` or `cover_crop` aimed at `eco-biodiversity` returns false and `ecosystemEnrollmentRecord` throws `RangeError`, surfaced as `VALIDATION_ERROR` | `ecosystem-markets.ts:191-195`; `advanced-systems.ts:2127-2133`; `programs.ts:1644-1649` | source-verified |
| Observable and recoverable | Rejections are coded (`FIELD_PRACTICE_INELIGIBLE`, `VALIDATION_ERROR`, `UNKNOWN_PROGRAM`) and echo reasons / programId, so an agent can correct the label | `advanced-systems.ts:2057-2059`, `:2080-2086`; `programs.ts:1536-1538`, `:1566-1571` | source-verified |
| Settled and durable | Rejection returns the original state unchanged — no fee, no record | `advanced-systems.ts:2081-2085`, `:2128-2132`; `programs.ts:1567-1571`, `:1645-1649` | source-verified |
| Repeatable and economical | Pure function; no state, seed or clock dependence. No economic claim from the gate itself | `ecosystem-markets.ts:143-154` | source-verified |

## Complete trace

- **Public tool / action:** `enroll_ecosystem_market` (`ecosystem_markets` / `enroll`, phase `*`, order 123); `enroll_ecosystem_market_season` (`programs` / `enroll_ecosystem_market_season`, phase `M/A/E`, order 24.4); `verify_ecosystem_credits` re-checks practice binding at verification.
- **Exact schema:** generated/closed schemas admit `programId`, `cropId`/`crop_id`, `practice`, `fieldId`/`field_id`, `acres`; the season tool adds `recordId` and `measurementUncertaintyPct` through `schemaWithExtraArgs` (`input-schema-fallbacks.ts:526-533`). `verify_ecosystem_credits` has a closed schema with `recordId`, `fieldId`, `field_id`, `loggedActions`, `practice` (`advanced-systems.ts:2204-2215`).
- **Registration / availability:** `TOOL_BY_NAME` duplicate guard (`registry.ts:908-917`); `isAgentAdmitted` / `providerVisibleTools` (`registry.ts:962-969`); `availableToolsForState` phase + prerequisite filter (`registry.ts:1054-1088`). Neither enrollment tool declares a `prerequisite`, so eligibility is a handler gate, not a discovery gate.
- **Handler → engine mutation:** `ecosystemFieldPracticeEligible` → `evaluatePracticeEvidence` over agent-filed operations-log rows (`verification.ts:599-626`); then `ecosystemEnrollmentRecord` → `ecosystemPracticeEligible` exact check.
- **Scheduler / Night:** none at eligibility time.
- **Persisted state / invariants:** no write on rejection; a successful enrollment appends a record validated by `assertEcosystemRecord` (`invariants-advanced-systems.ts:1038-1094`).
- **Observation / alert:** reason lists (`FIELD_PRACTICE_INELIGIBLE`) are returned in `data`; no dedicated eligibility alert.
- **Ledger / NAV settlement:** none on rejection (fail-closed before fee posting).
- **Evidence class:** source-verified.

## Notes

- `verify_ecosystem_credits` binds the claim with `evidence.practice = caller practice || record.practice` and `ecosystemEvidenceValid` requires `evidence.practice === record.practice` (`advanced-systems.ts:2264`; `ecosystem-markets.ts:247`), so a relabelled practice cannot clear verification either.
- The `habitat_strip` practice string is also the key reused by `certificationHabitatWorkRecorded` (`certifications.ts:411`) — the source of F-07, tracked in stage 5.

Findings: none for eligibility.
