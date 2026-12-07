# Pollinator-friendly (`pollinator_friendly`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-06-pollinator-friendly.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

Catalog: 0 transition years, 6% premium, 1,000c/acre, 1 record, 15% audit, 7 crop ids (`src/farmbench/catalog/data/certifications/certifications.json`). Pollinator-specific evidence helpers exist in the engine: `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15` and `certificationLowDriftTicketRecorded` / `certificationHabitatWorkRecorded` (`src/farmbench/engine/certifications.ts:303-375`), so habitat and low-drift spray records are corroborated rather than self-declared.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row |
| 2 | Enrolment | Fully functional | `createCertificationApplication` |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` + habitat/low-drift evidence helpers |
| 4 | Sale resolution | Fully functional | premium only with complete records (shared `resolveCertificationSale`) |
| 5 | Live vs advisory | Fully functional | audit draw, Night audit, suspend/reinstate |
| 6 | Observation/alerts | Fully functional | status, days remaining |
| 7 | Failure modes | Fully functional | specific paths |
| 8 | Profit/invariants | Not established | 1,000c/acre vs 6% premium needs a run |

## Findings

No material finding. The 15 m low-drift buffer is a published authority consumed by the ticket check rather than an arbitrary number.
Method: [verification.md](verification.md).
