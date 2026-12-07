# Verification - ecosystem-credit stacking farmer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified

- `ecosystemPracticeEligible` (`ecosystem-markets.ts:107`), `ecosystemEvidenceValid` (`200`), `verifyEcosystemCreditsForYear` (`421`), `ecosystemCreditPaymentCents` (`761`), `ecosystemCreditsNavCents` (`581`), `ecosystemPermanenceClawback` (`784`) exist.
- `programsToolEntries` and `advancedSystemsToolEntries` register the enrolment, verify, settle and cancel tools with no duplicate public name.
- The three catalog programs use distinct practices and distinct required actions.
- `expireEcosystemRecordsForState` is called from `compliance.ts:321`.
- The cancellation ledger path does not cap cash and reports `cancelled: true` unconditionally.

## What was not verified

- No `bun test`, dispatcher probe, check chain, model provider or lat CLI was run.
- No fixed-seed season; credit revenue and clawback magnitudes were not measured at runtime.
- The clawback-cash defect is proven from source flow, not executed.

## rg queries used

- `export function (verifyEcosystemCreditsFromState|ecosystemCreditPaymentCents|ecosystemPendingClawbackCents|expireEcosystemRecordsForState|ecosystemNavCents|ecosystemPracticeEligible|ecosystemEvidenceValid|verifyEcosystemCreditsForYear|requiredActionsForPractice|ecosystemPermanenceClawback|ecosystemCreditsNavCents)`
- `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`
- `enroll_ecosystem_market|verify_ecosystem_credits|settle_ecosystem_credits|cancel_ecosystem_enrollment|ecosystem`
- `postFsaArcPlc|crpRentalNight|settlementSweepsNight|expireEcosystemRecordsForState`

## Evidence summary

| Claim | Class |
|-------|-------|
| Distinct practice -> action mapping | source-verified |
| Evidence bound to state and operations log | source-verified |
| Payment once per record-year at program price | source-verified |
| Clawback posted without cash ceiling | source-verified |
| Cancelled flag can disagree with record status | source-verified |
| Economic viability | not established |
