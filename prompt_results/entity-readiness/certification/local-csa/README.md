# Local CSA (`local_csa`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-05-local-csa.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

Catalog: 0 transition years, 12% premium, 800c/acre, 1 record, 10% audit, 9 crop ids (`src/farmbench/catalog/data/certifications/certifications.json`). This is the one certification with a verified outlet restriction: `resolveCertificationSale` applies it only when the selling outlet declares `requires_certification` (`certificationOutletMatches`, `src/farmbench/engine/certifications.ts:512`), so a direct-market outlet without the flag earns nothing.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row |
| 2 | Enrolment | Fully functional | `createCertificationApplication` |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` gates the premium |
| 4 | Sale resolution | Fully functional | outlet-set restriction is explicitly enforced for `local_csa` in `resolveCertificationSale` |
| 5 | Live vs advisory | Fully functional | audit draw, Night audit, suspend/reinstate |
| 6 | Observation/alerts | Fully functional | status, days remaining |
| 7 | Failure modes | Fully functional | non-certified outlet pays no premium rather than erroring |
| 8 | Profit/invariants | Not established | 800c/acre vs 12% only on certified outlets needs a run |

## Findings

No material finding. The outlet restriction is the strongest-verified of the six certifications.
Method: [verification.md](verification.md).
