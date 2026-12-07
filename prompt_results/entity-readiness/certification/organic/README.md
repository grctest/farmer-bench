# Organic certification (`organic`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-01-organic.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional** - the certification machinery is real, but the 3-year transition means the 18% premium cannot be earned inside one 365-day run (the prompt says so and `certificationUnreachableThisRun` exists to disclose it).

Catalog: `organic` = 3 transition years, 18% premium, 3,000c/acre, 1 annual record, 25% audit, 15 crop ids (`src/farmbench/catalog/data/certifications/certifications.json`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row above; `CertificationDefinition` structural view (`src/farmbench/engine/certifications.ts`) |
| 2 | Enrolment | Fully functional | `createCertificationApplication` (line 778) validates eligibility, charges the per-acre fee, persists the application |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` (522) must pass before sale; `recordCertificationPractice` (818) logs evidence; missing records produce a specific withheld-premium outcome, not a silent premium |
| 4 | Sale resolution | Fully functional | `resolveCertificationSale` (965) applies the premium only for active, crop-covering applications with complete records; caller cannot forge status |
| 5 | Live vs advisory | Fully functional | `certificationAuditFires` (556), `auditCertificationsNight` (674), `suspendCertification` (856), `reinstateCertification` (900) all exported and wired in the Night audit |
| 6 | Observation/alerts | Fully functional | status/days-remaining/days-until-reinstatement reads (`certificationStatus`, `certificationDaysRemaining`, `certificationDaysUntilReinstatement`) feed status tools |
| 7 | Failure modes | Fully functional | ineligibility, missed records, ineligible outlet, duplicate application and suspended status each have a specific path |
| 8 | Profit/invariants | Not established | unreachable premium in 365 days; carryover-only |

## Findings

### CF-01 - Two authorities for the transitional organic profile (Low)

- Where: `ORGANIC_TRANSITIONAL_DEFINITION` (`src/farmbench/engine/certifications.ts:29`) has `crop_ids: ['*']` while the catalog row lists 15 specific crop ids. `certificationsWithTransitional` (line 164) merges the code definition.
- Impact: the same certification has an engine-owned and a catalog-owned definition that disagree on crop coverage.
- Fix: keep one authority (catalog row) or make the code definition derive from it.
- Positive regression: `certificationCoversCrop` returns the same answer for both paths.
- Negative regression: an unsupported crop is rejected either way.

Method: [verification.md](verification.md).
