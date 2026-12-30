# Stage 2 — Evidence gate

## Scope

Does evidence actually gate issuance through `ecosystemCreditUnits` and
`verifyEcosystemCredits` / `verifyEcosystemCreditsFromState`?

## What works

- `verify_ecosystem_credits` (`advanced-systems.ts:2299`) calls
  `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:758`).
- `ecosystemEvidenceValid` requires a shaped evidence object whose `fieldId`
  matches the enrolled field and whose `loggedActions` are each corroborated by
  a **completed** work order on that field in the current crop year
  (`ecosystem-markets.ts#corroboratedPracticeAction`). Free-text logs do not
  count.
- `ecosystemCreditUnits` (`ecosystem-markets.ts:165`) computes
  `acres × years × rate × (1 − uncertainty/100)`; the per-program rate is
  `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (0.35 carbon, 12 water, 1 biodiversity,
  8 nitrogen).
- `ecosystemEnrollmentGuards` refuses a duplicate enrollment on the same
  program/field/year (`ALREADY_ENROLLED`) and any overlapping field-year claim
  (`PROGRAM_CONFLICT`).

## Probe evidence (seed 1)

- `enroll_ecosystem_market_season` (5 acres, eco-carbon-cover, F-001) →
  `OK`, record `ECO-0-1-1`, `contractYears: 1`, `endsYearIndex: 1`, fee
  1,750c debited from cash.
- `verify_ecosystem_credits` with `loggedActions: []` →
  `code: REJECTED`, `reasons: ['invalid_evidence']`, `status: rejected`,
  `creditsIssued: 0`.
- After a completed `plant` work order and filed log exist,
  `verify_ecosystem_credits` → `OK`, `accepted: true`, `creditsIssued: 1.75`,
  `settlementQuoteCents: 3150`.

## Gaps and defects

1. **A failed verification locks the record for the crop year.**
   `verifyEcosystemCreditsFromState` allows re-verification of a rejected
   record only when `lastVerificationYearIndex !== state.clock.yearIndex`.
   The failed attempt already stamps `lastVerificationYearIndex` to the current
   year, so a retry in the same year returns `record_not_active` (probe
   `VERIFY_REJECTED_RETRY`: `REJECTED`, `reasons: ['record_not_active']`). The
   agent must enroll a new record and pay the registry fee a second time.
2. **The enrolled crop is not bound to the field's crop.**
   `enroll_ecosystem_market*` and `ecosystemPracticeEligible` only check
   `program.eligible_crop_ids.includes(cropId)` for the caller-supplied
   `cropId`; `ecosystemFieldPracticeEligible` checks field existence, acreage
   and completed actions, but never the field's `cropStand.cropId` or the
   completed work order's `effectData.cropId`. A field growing a non-eligible
   crop can be enrolled and verified under an eligible crop id.
3. **`verifyEcosystemCredits` (the legacy helper) remains exported** and skips
   the state-backed evidence seam; its only live caller is
   `src/farmbench/runner/scripted.ts:720`. All public tool paths correctly use
   `verifyEcosystemCreditsFromState`, so this is a dead seam to remove or
   gate.

## Evidence

- `lat.md/marketing-channels.md#Ecosystem markets`
- `lat.md/environmental-systems.md` (state-backed evidence requirement)
- `src/farmbench/engine/ecosystem-markets.ts:165` (`ecosystemCreditUnits`), `:270` (`ecosystemEvidenceValid`), `:591` (`verifyEcosystemCredits`), `:758` (`verifyEcosystemCreditsFromState`)
- `src/farmbench/tools/registry/advanced-systems.ts:2299` (`verify_ecosystem_credits`)
- `runtime-probed`: `VERIFY_WITHOUT_EVIDENCE`, `VERIFY_REJECTED_RETRY`, `VERIFY_WITH_EVIDENCE`

## How to fix

- Allow re-verification of a same-year `rejected` record when the evidence
  becomes valid (or do not stamp `lastVerificationYearIndex` on an
  evidence-validation rejection).
- Resolve the field's actual crop in `ecosystemFieldPracticeEligible` and reject
  an enrolled `cropId` that does not match `field.cropStand?.cropId` (or the
  completed work order's `effectData.cropId`).
