# Stage 4 — Verification

Question: are credits checked against practice?

## What works

- **source-verified** `verifyEcosystemCredits` (`ecosystem-markets.ts:425`) and
  `verifyEcosystemCreditsForYear` (`:478`) gate on practice and evidence checks;
  `verifyEcosystemCreditsFromState` (`:557`) is the state-backed path used by the
  `verify_ecosystem_credits` tool (`advanced-systems.ts:2170`): evidence must resolve to a real
  field and filed operations, and `ecosystemEvidenceKind` selects a current-year soil test or
  fresh imagery for soil-test/remote-sensing programs.
- **source-verified** the one-year helper allows only one verification per crop year, and a
  measurement advisory is reported rather than silently passed.
- **source-verified** the certificate path corroborates habitat and low-drift work through
  `certificationHabitatWorkRecorded`/`certificationLowDriftTicketRecorded`.

## Gaps

- Verification is an agent-invoked tool, not a Night audit: an agent that never calls it keeps
  `enrolled` records forever (they never become `verified`, never pay, never expire before term).
- Evidence is checked at call time only; there is no periodic re-verification.

## Fix

- Run a Night verification sweep for due enrolled records (mirroring `expireEcosystemRecordsForState`)
  and record skipped draws with a reason.
