# Stage 3: Evidence authority

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `verify_ecosystem_credits` requires `recordId`; evidence fields are `fieldId`, `loggedActions`, `practice` | `advanced-systems.ts:2124-2144` |
| Reachable | Unknown record/program refused | `advanced-systems.ts:2149-2162` |
| Executed | `verifyEcosystemCreditsFromState` reads persisted operations log rows, not caller booleans | `ecosystem-markets.ts:557-635` |
| Effective | Hand-built `practiceVerified` is not a caller input; evidence must match agent-filed actions on the field | `ecosystem-markets.ts:200-227` |
| Observable | Returns `accepted` plus specific `reasons` (`invalid_evidence`, `PROGRAM_CONFLICT`, `missing_soil_test`, `already_verified_this_year`) | `advanced-systems.ts:2192-2200` |
| Settled | No cash at verification | same |
| Repeatable | One verification per crop year per record | `ecosystem-markets.ts:523-525` |

## Trace and notes

- Positive: `ecosystemEvidenceValid` requires non-empty field, non-empty actions, matching practice, a real field with enough acres, and every action present as a `filedByAgent` operations-log row targeting that field (`ecosystem-markets.ts:200-227`). A caller cannot pass `practiceVerified`.
- **F-03 (High):** there is no record-status gate. A `cancelled` or `expired` record with valid evidence is re-verified by `verifyEcosystemCreditsForYear` (`:478-550`) and becomes `verified` again; the settle tool then accepts it (`advanced-systems.ts:2223-2227`). Only `lastVerificationYearIndex === current year` blocks a repeat.
- **F-04 (Medium):** measurement uncertainty is caller-declared at enrollment (`advanced-systems.ts:2051-2059`) and reused at verification (`ecosystem-markets.ts:612`). A caller can set 0 to maximize credits; the only forced floor is the 5% remote-sensing advisory (`:528-533`).

Findings: F-03, F-04.
