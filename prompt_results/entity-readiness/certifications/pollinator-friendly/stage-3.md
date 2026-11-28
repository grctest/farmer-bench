# Stage 3: Record and practice duties

This document audits the **record and practice duties** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Public tool | `log_certification_record` phase `M/A/E` (`tools/registry/certification.ts:209-336`); accepts `fieldId|herdId`, `kind`, `day`, `yearIndex` (`:218-236`) | source-verified |
| Evidence check | `certificationRecordHasEvidence` `certifications.ts:287-301` — shape and day/year bounds | source-verified |
| Corroboration | `certificationEvidenceCorroborated:388-425` — field history by year only (PF-N2), work order by field + complete | source-verified |
| Mutation | `recordCertificationPractice:737-772` increments `recordCount`, appends evidence when supplied | source-verified |
| Completion gate | `certificationRecordsComplete:443-474` — certified + annual dated evidence for every year since `startedAt` | source-verified |
| Settlement | Withheld premium plus `CERTIFICATION_PREMIUM_WITHHELD` notice `certifications.ts:1007-1029` | source-verified |

## Gate assessment

Exposed/executed: `log_certification_record` validates field/herd existence and corroboration before mutating. Effective: corroboration is year-only for field history (PF-N2). Observable/recoverable: specific `VALIDATION_ERROR` with unchanged state; completion gate disclosed via `get_certifications`.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Public tool | `log_certification_record` | source-verified |
| Evidence check | `certificationRecordHasEvidence` | source-verified |
| Corroboration | `certificationEvidenceCorroborated:388-425` | source-verified |
| Mutation | `recordCertificationPractice:737-772` | source-verified |
| Completion gate | `certificationRecordsComplete:443-474` | source-verified |
| Settlement | `CERTIFICATION_PREMIUM_WITHHELD` | source-verified |

## Findings raised by this stage

PF-N2
