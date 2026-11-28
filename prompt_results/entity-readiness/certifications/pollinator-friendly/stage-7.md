# Stage 7: Failure modes and recovery

This document audits the **failure modes and recovery** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Ineligible practice | `FIELD_PRACTICE_INELIGIBLE` `certification.ts:143-149` — state-derived reason, no fee | source-verified |
| Duplicate enrolment | `ALREADY_ENROLLED` `certification.ts:85-99` — unchanged state | source-verified |
| Bad record | `VALIDATION_ERROR` `certification.ts:264-293` — unknown field/herd or uncorroborated evidence | source-verified |
| Withheld premium | `CERTIFICATION_PREMIUM_WITHHELD` notice `certifications.ts:1007-1029`, zero premium, non-destructive | source-verified |
| Suspension / recovery | `suspendCertification` `certifications.ts:775-797`, `certificationReinstatementFeeCents:799-812`, `reinstateCertification:819-860` | source-verified |
| No mint | Fee/premium/fine all use `postLedgerEntry` against cash; rejections return the incoming state object | source-verified |

## Gate assessment

Recoverable: every rejection is specific and returns unchanged state; suspension has a published reinstatement fee and tool. The withheld-premium notice names the missing records. No mint path found.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Ineligible practice | `FIELD_PRACTICE_INELIGIBLE` | source-verified |
| Duplicate enrolment | `ALREADY_ENROLLED` | source-verified |
| Bad record | `VALIDATION_ERROR` | source-verified |
| Withheld premium | `CERTIFICATION_PREMIUM_WITHHELD` | source-verified |
| Suspension / recovery | `suspendCertification` | source-verified |
| No mint | `postLedgerEntry` | source-verified |

## Findings raised by this stage

None.
