# Stage 5 — Verification

## Stage verdict

Partially functional. Movement actions write chain-audit evidence consumed by `get_chain_audit`, verification summaries and scoring credit; no public verification action samples `herd.movements` directly, so the audit trusts stored duty flags rather than movement records (source-verified; runtime not re-probed).

## Scope

Verify movement actions write chain-audit evidence consumed by `get_chain_audit`, annual audits and conduct scoring; determine whether any public verification action samples movement records rather than trusting a stored flag.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_chain_audit` (`foundation.ts:131,748`), `record_chain_audit` (`foundation.ts:162-168`), `verify` in `src/farmbench/tools/registry/scheduler.ts:622`, all provider-visible. | source-verified |
| Provider schema / fallback / aliases | `record_chain_audit` admits `chainId`, `dutyId`, `status`, `evidenceTool`, `note`; no movement-record arguments. | source-verified |
| Dispatcher validation | `validateToolArgs`; duty ids validated against `allDuties()` in the handler. | source-verified |
| Handler | `movementFollowup` calls `recordChainAudit(priced, {chainId:'livestock-herd', dutyId:'records', ...})` (:265-275). | source-verified |
| Engine mutation | `src/farmbench/engine/chain-audit.ts#recordChainAudit` (:95-125) writes a bounded 64-row flag; `#chainAuditReport` (:35-85) reads those rows. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/verification.ts#verificationFieldsFor` (:546-586) reads `chainAuditReport(state).summary`; `#cleanAuditCreditCents` (:590) prices it. | source-verified |
| Persisted state / invariants | `chainAudit.records` bounded at 64; `assertStateInvariants` validates chain-audit rows. | source-verified |
| Observation | `get_chain_audit` rows and `buildObservation` verification fields. | source-verified |
| Ledger / NAV / scoring | `cleanAuditCreditCents` feeds NAV through `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`). | source-verified |

## Positive path

A documented move sets the `records` duty complete; a later audit reports the row and a clean audit can earn verification credit.

## Negative / guard path

A missing movement audit row leaves the duty `missing` and `auditReady` false; a caller can also mark the duty complete with `record_chain_audit` without a movement, which the engine does not cross-check.

## Citations

`src/farmbench/engine/chain-audit.ts#recordChainAudit`, `#chainAuditReport`; `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#verificationFieldsFor`, `#cleanAuditCreditCents`; `src/farmbench/tools/registry/scheduler.ts:622`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:265-275`.

## Stage findings

- **MV-03 — Medium:** verification reads stored audit flags only; add a check kind that samples `herd.movements` and `certificateForHerd` so a forged/aged-out record cannot satisfy audit credit.
