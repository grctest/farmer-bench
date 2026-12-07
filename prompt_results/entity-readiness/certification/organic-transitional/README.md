# Transitional organic certification (`organic_transitional`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-02-organic-transitional.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional** - the one-season organic entry point is implemented and reachable within 365 days, but its crop coverage has two disagreeing authorities.

Catalog: 0 transition years, 9% premium, 1,500c/acre, 2 records, 35% audit, 15 crop ids. Engine definition: `ORGANIC_TRANSITIONAL_DEFINITION` with `crop_ids: ['*']` (`src/farmbench/engine/certifications.ts:29`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Partially functional | catalog vs engine coverage disagree (CF-01) |
| 2 | Enrolment | Fully functional | `createCertificationApplication` charges the fee and persists the application |
| 3 | Record duties | Fully functional | 2 records required; `certificationRecordsComplete` gates the premium; `recordCertificationPractice` logs evidence |
| 4 | Sale resolution | Fully functional | `resolveCertificationSale` applies 9% at eligible outlets with complete records |
| 5 | Live vs advisory | Fully functional | audit draw (`certificationAuditFires`), Night audit, suspend/reinstate |
| 6 | Observation/alerts | Fully functional | status, days remaining, unreachable-this-run flag |
| 7 | Failure modes | Fully functional | specific non-destructive paths |
| 8 | Profit/invariants | Not established | 1,500c/acre + 2 records vs 9% premium needs a fixed-seed run |

## Findings

- CF-01 (Low) applies: `ORGANIC_TRANSITIONAL_DEFINITION.crop_ids = ['*']` vs the catalog's 15 crops.

Method: [verification.md](verification.md).
