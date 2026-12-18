# Stage 4 — Verification

Question: are credits checked against practice?

## What works

- **source-verified** `verify_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts:2195-2292`)
  calls `verifyEcosystemCreditsFromState` (`src/farmbench/engine/ecosystem-markets.ts:633-744`).
  Evidence must resolve to a real field, stay within its acreage, and match agent-filed operations
  (`ecosystemEvidenceValid`, 237-263); the practice check reads required actions per practice
  (`requiredActionsForPractice`, 265-276; `evaluatePracticeEvidence`,
  `src/farmbench/engine/verification.ts:594-626`).
- **source-verified** the state-backed path rejects CRP conflicts, field-year stacking conflicts, and
  already-settled field-years, and `verifyEcosystemCreditsForYear` allows one verification per crop
  year (`ecosystem-markets.ts:535-626`, `680-715`).
- **source-verified** `ecosystemEvidenceKind` makes soil-test programs require a current-year filed
  soil test; remote-sensing programs get a 5% advisory when imagery is missing rather than a silent
  pass (`ecosystem-markets.ts:353-393`, `582-609`).
- **source-verified** the certification path corroborates habitat and low-drift work through
  `certificationHabitatWorkRecorded`/`certificationLowDriftTicketRecorded`
  (`src/farmbench/engine/certifications.ts:373-433`, gating at 490-516).

## Gaps

- Previous gap still present (F4): verification is agent-invoked only. No Night sweep verifies due
  records, and there is no periodic re-verification; an unverified record simply expires unpaid.
- New (N1): the "filed operations" evidence is self-authored. `file_log_entry`
  (`src/farmbench/tools/registry/records.ts:21-52`) writes arbitrary `action`/`targetId` entries with
  `filedByAgent: true` (`src/farmbench/engine/operations-log.ts:199-248`), and
  `ecosystemEvidenceValid` accepts exactly those (254-262). Machine-filed entries for completed work
  orders are `filedByAgent: false` (92-112) and do not count. The certification path's
  `certificationEvidenceCorroborated` (`certifications.ts:533-575`) shows the stronger pattern.
- New (N3): the claimed crop is never persisted or re-checked at verification; `cropId` is only a
  one-time enrollment argument (`ecosystem-markets.ts:191`, state type 294-319).
- New (N4): a record enrolled above field acreage can never pass `ecosystemEvidenceValid` (`253`).

## Fix

- Corroborate each claimed action against a completed work order or field history, not the free-text log.
- Persist `cropId` and require the field's stand/history for it in the claim year.
- Add a Night verification sweep with recorded skipped draws.
- Reject over-acreage enrollment up front.

## Verdict

Verification is state-backed and year-bounded, but its evidence authority is agent-authored and its
crop binding is absent. **Gapped.**
