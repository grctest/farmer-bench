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

## Enhancement pass

Re-verified against current source (no runtime, no tests, no lat CLI):

- F101-02: clawback still uncapped `fines`/`cash` (`programs.ts:1232-1249`); handler `yearsHeld` still lacks the day adjustment (`:1208-1211`) while `get_ecosystem_markets` previews the day-adjusted `ecosystemPendingClawbackCents` (`advanced-systems.ts:273-276`, `ecosystem-markets.ts:826-847`). Re-graded Medium -> High: an agent can cancel one day before the start anniversary, keep the verified credits and avoid the 2x clawback the preview shows. Fix improved: put the year math inside `ecosystemPermanenceClawback` (shared by both callers) rather than exporting and calling the helper from one site.
- F101-03: `cancel_ecosystem_enrollment` still returns `OK`/`cancelled: true` unconditionally (`programs.ts:1268-1284`) although the record can stay `verified` (`ecosystem-markets.ts:610-620`). Confirmed Low.
- F101-01 (prior High lead): confirmed resolved - `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` now maps the three practices to distinct actions (`catalog/ecosystem-markets.ts:20-26`). The prompt's still-open note is stale.

Not re-verified: no fixed-seed run; credit revenue and clawback magnitudes unmeasured; no dispatcher probe.

Queries/reads used: `grep requiredActionsForPractice|ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`, `grep ecosystemPendingClawbackCents`, `grep settlementQuoteCents`, `grep registryFeeCents` (`*.ts`); reads of `programs.ts:1180-1299`, `ecosystem-markets.ts:195-274,575-874`, `advanced-systems.ts:240-299,1615-1674,1788-1868`, `catalog/ecosystem-markets.ts:1-60`, `certifications.ts:590-629`, `scoring.ts:160-175`.

Evidence-class summary: source-verified - F101-02 (corrected/re-graded), F101-03, F101-01 resolved; committed-artifact - none; runtime-probed - none.
