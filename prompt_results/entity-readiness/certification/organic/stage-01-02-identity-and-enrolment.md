# Stages 1-2 - Identity and enrolment (organic)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. All rows source-verified.

## Stage 1 - Identity and catalog

| Gate | Evidence | Result |
|---|---|---|
| Catalog row loads | `certifications.json` `organic`: transition 3 y, premium 18, fee 3,000¢/ac, 1 record, 25% audit, 15 crop ids | Pass |
| Structural view | `CertificationDefinition` (`src/farmbench/engine/certifications.ts:44-60`) | Pass |
| Status tool exposes it | `get_certifications` (`src/farmbench/tools/registry/certification.ts:391-499`) lists `availablePrograms` with transition years, premium, `premiumCarryoverOnly`, `reachableThisRun`, audit probability and record requirement | Pass |
| `get_programs` | Programs registry (`src/farmbench/tools/registry/programs.ts`) is the FSA/CRP surface; certification is read through `get_certifications` (the prompt's "`get_programs` exposes it" is satisfied only on the certification tool) | Note |
| Reachability claim honest | `certificationUnreachableThisRun` (`certifications.ts:187-192`) is true for organic (3*365 > 365-day), the catalog description says the premium is carryover-only, and `get_certifications` flags `premiumCarryoverOnly: true` / `reachableThisRun: false` | Pass in a 365-day run; ORG-4 in multi-year runs |
| Transitional sibling | `organic_transitional` is in the catalog (`certifications.json`) and a hardcoded fallback exists (`ORGANIC_TRANSITIONAL_DEFINITION`, `certifications.ts:29-41`, merged only when absent at `:175-184`) | CF-01 (dead fallback, divergent `crop_ids: ['*']`) |

## Stage 2 - Enrolment and eligibility

Tool: `apply_certification` (`certification.ts:78-252`), domain `certification`, phase M/A/E, schema with `certification`/`certificationId`/`program` aliases, `acres`, `confirm`, `answers`, `notes`.

| Gate | Evidence | Result |
|---|---|---|
| Unknown id rejected | `UNKNOWN_CERTIFICATION` (`certification.ts:113-118`) | Pass |
| Duplicate enrolment rejected | `ALREADY_ENROLLED` on a non-expired existing application (`certification.ts:120-134`) | Pass |
| Acres bounded by farm | `< totalAcres` check (`certification.ts:135-150`) | Pass |
| Unreachable transition requires consent | `CONFIRM_REQUIRED` with `unreachableThisRun`, `daysRemaining`, `feeCents` unless `confirm: true` (`certification.ts:157-177`) | Pass |
| State-gated practice | `certificationPracticeReady` (`certifications.ts:387-464`): commodity acreage/history for the organic category; welfare/grazing/habitat for their categories | Pass |
| Fee charged once | 3,000¢ x acres posted to `marketing`/`cash` (`certification.ts:196-212`) after all gates | Pass |
| Dated status recorded | `createCertificationApplication` (`certifications.ts:791-827`) stores `startedAt`, precomputed `certifiedAt`, `acres`, `feeCents`, empty records | Pass |
| Rejected application posts nothing | Every refusal returns the input `state` before the ledger call | Pass |
| Rejects an in-year certified claim | Structurally impossible: status is `applying` until `startedAt + 3*365` (`certifications.ts:100-105`) | Pass by construction |

## Verdict for stages 1-2

Identity and enrolment pass. The only defect is the dead, divergent transitional fallback (CF-01).
