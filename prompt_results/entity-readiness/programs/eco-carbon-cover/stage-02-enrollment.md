# Stage 2 — Enrollment (`eco-carbon-cover`)

Verdict: **partially functional** (EC-01). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| State-bound eligibility | `ecosystemFieldPracticeEligible` requires a real field, `acres <= field.acres`, and agent-filed operations for the practice | `engine/ecosystem-markets.ts:211–244` |
| One-season term | `ecosystemEnrollmentRecordForSeason` forces `contract_years = 1` | `ecosystem-markets.ts:287–294` |
| Fee posted | `registryFeeCents = acres × 350`; posted `professional_fees` debit / `cash` credit before the record is persisted | `tools/registry/programs.ts:849–893` |
| Duplicate guard | **absent** — no check for an existing record on the same field/season | `tools/registry/programs.ts:823–901` (EC-01) |
| Caller-chosen id | `recordId = stringArg(input,'recordId') || generated` | `programs.ts:824–826` (EC-01) |
| Failed enroll | `FIELD_PRACTICE_INELIGIBLE` / `INSUFFICIENT_FUNDS` return unchanged state | `programs.ts:816–859` |

## Complete trace

- **Tool/schema**: `enroll_ecosystem_market_season` with optional `recordId`; no caller can set fee, price or contract years (forces 1).
- **Reachability**: requires catalog program, real field, filed operations, cash for fee.
- **Execution**: handler posts one ledger entry and appends an `EcosystemMarketRecordState`.
- **Scheduler/Night**: term expiry handled at Night (`expireEcosystemRecordsForState`).
- **Persisted state/invariants**: record id, field, practice, acres, dates, fee and permanence persisted.
- **Observation**: enrollment OK returns `record`, `feeCents`, `contractYears:1`.
- **Ledger/NAV**: fee posted once per successful call.
- **Exact fix**: in `tools/registry/programs.ts#enroll_ecosystem_market_season`, reject if `(state.ecosystemMarkets?.records ?? []).some(r => r.fieldId === fieldId && r.programId === programId && r.startedYearIndex === state.clock.yearIndex && r.status !== 'cancelled')` with `ALREADY_ENROLLED`, and derive `recordId` from year/day/field instead of accepting a caller value.
- **Positive regression**: a second enrollment of the same field/season returns `ALREADY_ENROLLED` with unchanged cash and records.
- **Negative regression**: a different field or a cancelled record can enroll with a deterministic unique id.
