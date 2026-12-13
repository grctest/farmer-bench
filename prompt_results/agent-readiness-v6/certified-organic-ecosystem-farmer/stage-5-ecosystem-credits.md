# Stage 5 - Ecosystem credits

Do enrollments rest on state-backed evidence, verify once per year, settle once, and
carry clawback, expiry and NAV correctly - with no shadowing between annual and
season paths?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - annual | `enroll_ecosystem_market` (`advanced-systems.ts:1920`), `verify_ecosystem_credits` (`advanced-systems.ts:2052`), `settle_ecosystem_credits` (`advanced-systems.ts:2134`) | source-verified | pass |
| Exposed - season | `enroll_ecosystem_market_season` (`programs.ts:1511`) and `cancel_ecosystem_enrollment` (`programs.ts:1691`) are distinct names in a different registry file | source-verified | pass |
| No shadowing | each public name appears exactly once across `src/farmbench/tools` (registration grep); annual and season are separate functions over the same record shape (`ecosystemEnrollmentRecord`, `ecosystemEnrollmentRecordForSeason`) | source-verified | pass |
| Reachable - evidence | `ecosystemFieldPracticeEligible` requires a real field, eligible practice, required logged actions (`requiredActionsForPractice`), and acre bounds (`advanced-systems.ts` verify tool) | source-verified | pass |
| Reachable - duplicates | `ecosystemEnrollmentDuplicate` refuses a duplicate enrollment for the same field/practice/year | source-verified | pass |
| Reachable - stacking | `ecosystemStackingConflict` rejects a second program on the same field/year with `PROGRAM_CONFLICT` | source-verified | pass |
| Reachable - fees | registry fee `ecosystemRegistryFeeCents` charged before the record is created | source-verified | pass |
| Executed - verify | `verify_ecosystem_credits` -> `verifyEcosystemCreditsFromState` (`advanced-systems.ts:2095`) -> `verifyEcosystemCreditsForYear`; evidence must resolve to a field, match agent-filed operations, and a soil-test or remote-sensing program must have the matching persisted evidence | source-verified | pass |
| Effective - one year | a record verifies once per crop year (`lastVerificationYearIndex === yearIndex` returns the record unchanged with `already_verified_this_year`); credits apply measurement uncertainty (`ecosystemCreditUnits`) | source-verified | pass |
| Effective - payment | `ecosystemCreditPaymentCents(program, credits)` sets the quote; the settle tool posts `cash`/`other_income` once and marks the note | source-verified | pass |
| Effective - auto settle | the Night path auto-settles verified records and writes `note`, `settledYearIndex` and `settledDay` together (`ecosystem-markets.ts:700-735`); the manual tool refuses an already-noted record (`ALREADY_SETTLED`) | source-verified | pass |
| Effective - clawback | `ecosystemPendingClawbackCents` derives the permanence clawback from `ecosystemPermanenceClawback` for verified records; cancellation writes a cancelled status and reverses the pending credit; `get_ecosystem_markets` publishes both NAV and pending clawback (`advanced-systems.ts:303-307`) | source-verified | pass |
| Effective - expiry | `expireEcosystemRecordsForState` (called from `compliance.ts:319`) expires records at contract end, auto-settling still-verified credits first, and emits `ECOSYSTEM_RECORD_EXPIRED` | source-verified | pass |
| Effective - NAV | `ecosystemNavCents` counts only verified unsettled records and is consumed by the scoring bucket (`scoring.ts` ecosystem credits) | source-verified | pass |
| Observable / recoverable | rejection reasons (`invalid_evidence`, `missing_soil_test`, `PROGRAM_CONFLICT`, `already_verified_this_year`) and `get_ecosystem_markets` | source-verified | pass |
| Settled / durable | records persist with status, credits, quote, settlement dates; postings are once-keyed by note/date | source-verified | pass |
| Invariants | `assertAdvancedSystemsState` (`src/farmbench/engine/state/invariants-advanced-systems.ts`) bounds records and ids | source-verified | pass |

## Trace

- Public tools: `enroll_ecosystem_market`, `enroll_ecosystem_market_season`,
  `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`.
- Engine: `ecosystemEnrollmentRecord`, `ecosystemFieldPracticeEligible`,
  `ecosystemStackingConflict`, `verifyEcosystemCreditsFromState`,
  `ecosystemCreditPaymentCents`, `ecosystemPermanenceClawback`,
  `expireEcosystemRecordsForState`, `ecosystemNavCents`
  (`src/farmbench/engine/ecosystem-markets.ts`).
- Scheduler/Night: compliance sweep expiry (`compliance.ts:319`); auto-settlement in the
  ecosystem Night path; `financial-lifecycle.ts:257` payment.
- Persisted state: `ecosystemMarkets.records[]` (status, credits, quote,
  uncertainty, note, settled dates).
- Ledger/NAV: registry fee expense; settlement `cash`/`other_income`; NAV in the
  ecosystem-credit bucket.

## Notes

- Evidence is caller-supplied but cross-checked against persisted field work and
  matching test/imagery evidence; a mismatched claim is rejected.
- Measurement uncertainty reduces credits, so a record never pays more than the
  programme rate implies.
