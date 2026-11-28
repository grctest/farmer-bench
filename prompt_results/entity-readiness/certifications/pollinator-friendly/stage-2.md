# Stage 2: Enrolment and eligibility

This document audits the **enrolment and eligibility** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Public tool | `apply_certification` phase `M/A/E` (`tools/registry/certification.ts:42-208`); schema admits `certification|certificationId|certification_id|program`, `acres`, `confirm`, `answers`, `notes` (`:52-65`) | source-verified |
| Duplicate guard | `ALREADY_ENROLLED` at `:85-99` — active non-expired application for the same id | source-verified |
| State gate | `certificationPracticeReady` `certifications.ts:312-379`, pollinator branch `:355-371`; called at `certification.ts:143` | source-verified |
| Acres gate | `:100-115` — finite positive acres not exceeding total field acres | source-verified |
| Fee | `:158-174` — `postLedgerEntry` debit `marketing` / credit `cash` at `fee_cents_per_acre * acres` | source-verified |
| Success payload | `:192-204` — application id, `transitionYears`, `daysRemaining`, `premiumPct`; record obligation absent (PF-N4) | source-verified |

## Gate assessment

Exposed/reachable: one `apply_certification` entry, phase `M/A/E`, closed generated schema, hidden only when prerequisites fail (none for certification). Executed: duplicate/acres/practice/cash gates precede one balanced fee posting. Effective: status `certified` is persisted on the same call. Gate failure: crop-presence-only practice check (PF-N1).

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Public tool | `apply_certification` | source-verified |
| Duplicate guard | `ALREADY_ENROLLED` | source-verified |
| State gate | `certificationPracticeReady` | source-verified |
| Acres gate | `:100-115` | source-verified |
| Fee | `:158-174` | source-verified |
| Success payload | `:192-204` | source-verified |

## Findings raised by this stage

PF-N1, PF-N4
