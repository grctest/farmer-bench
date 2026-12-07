# Stage 3 - Enrollment

**Verdict: Partially functional.**

Enrollment persists one record per call with the published 400 c/acre registry fee and a
term, but the two enroll tools disagree: the season tool checks duplicates and stacking,
the non-season tool does not; and the season tool's one-year contract reduces the
record's `permanenceYears` to 1, so the advertised five-year permanence is not carried.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `enroll_ecosystem_market` / `..._season` | `advanced-systems.ts:1576`, `programs.ts:1010` | source-verified |
| Executed | record built with fee and term | `ecosystem-markets.ts:121-126`, `:152-190` | source-verified |
| Executed | season term forced to 1 year | `ecosystem-markets.ts:36`, `:68-75`, `:408-415` | source-verified |
| Executed | `permanenceYears = min(permanence, contractYears)` | `ecosystem-markets.ts:188` | source-verified |
| Reachable | duplicate guard | `programs.ts:1060-1078` via `ecosystemEnrollmentDuplicate` (`:301-314`) | source-verified |
| Reachable | stacking guard | `programs.ts:1079-1095` via `ecosystemStackingConflict` (`:287-298`) | source-verified |
| Recoverable | insufficient funds | `programs.ts:1121-1131`, `advanced-systems.ts:1652-1658` | source-verified |
| Settled | registry fee posts once per accepted enroll | `programs.ts:1132-1151`, `advanced-systems.ts:1660-1679` | source-verified |

## Trace

- **Public tool/action and schema**: `enroll_ecosystem_market_season` uses
  `schemaWithExtraArgs` with extras `recordId`, `measurementUncertaintyPct`
  (`programs.ts:1019-1026`); `enroll_ecosystem_market` has no explicit input schema.
- **Registration/availability**: no prerequisite.
- **Handler**: season tool checks duplicate (`:1061`) then conflict (`:1079`); non-season
  tool (`advanced-systems.ts:1585-1701`) checks neither.
- **Engine mutation**: appends the record to `ecosystemMarkets.records`.
- **Scheduler/Night**: expiry/settlement via `compliance.ts:321`.
- **Persisted state/invariants**: `ecosystemMarkets.records` (`invariants-advanced-systems.ts:916`).
- **Observation**: `OK` with `record`, `feeCents`, `contractYears`.
- **Ledger/NAV**: registry fee debits `professional_fees`, credits `cash`; NAV deducts fee
  (`ecosystem-markets.ts:772-781`).

## Notes

The catalog fee is `registry_fee_cents_per_acre: 400` for `eco-biodiversity`
(`programs.json:57`), applied as `round(400 × acres)` (`ecosystem-markets.ts:121-126`).
Expired records do not block a fresh enrollment for the same field-year because
`ecosystemRecordActive` excludes `expired`/`rejected` (`:278-284`).
