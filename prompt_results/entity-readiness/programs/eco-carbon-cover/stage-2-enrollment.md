# Stage 2: Enrollment

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `enroll_ecosystem_market` (ecosystem_markets domain, phase `*`) requires `programId`, `fieldId`, `practice`, `acres` | `advanced-systems.ts:1992-2000` |
| Reachable | Unknown program/field refused; registry fee must be affordable | `advanced-systems.ts:2006-2011`, `:2068-2077` |
| Executed | Builds a record with `ecosystemEnrollmentRecord`, posts the fee, appends it | `advanced-systems.ts:2040-2112` |
| Effective | Persists program id, field, practice, acres, term, registry fee, permanence years | `ecosystem-markets.ts:152-191` |
| Observable | Returns `record`, `feeCents`, `pendingEvidence` | `advanced-systems.ts:2113-2118` |
| Settled | One ledger entry for the fee | `advanced-systems.ts:2079-2098` |
| Repeatable | **No duplicate or stacking guard** | see F-02/F-03 |

## Trace and notes

- **F-01 (Critical):** the record id is `stringArg(input,'recordId')` when supplied (`advanced-systems.ts:2037-2039`) with no uniqueness check. The advanced-systems invariant rejects a duplicate id (`invariants-advanced-systems.ts:933-936`), so a second enrollment with the same id persists and then fails the next tick with `TypeError` (harness fault).
- **F-02 (High):** `ecosystemEnrollmentDuplicate` (`ecosystem-markets.ts:302-315`) and `ecosystemStackingConflict` (`:288-299`) exist but are not called at enrollment; a field can carry several active records for the same year.
- The handler enrolls even when `eligibility.ok` is false (e.g. missing logged actions): it only refuses `no_field`/`unknown_field` (`advanced-systems.ts:2026-2035`) and reports `pendingEvidence`. That is a deliberate pending-evidence design but means evidence is not a gate.
- `ecosystemEnrollmentRecordForSeason` (`:465-472`) is the one-year variant; the tool uses the catalog's 5-year term, because it calls `ecosystemEnrollmentRecord` without `contractYears`.
- Fee posting is cash-checked first, so a failed enrollment posts nothing.

Findings: F-01, F-02.
