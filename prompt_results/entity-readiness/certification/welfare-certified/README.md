# Welfare-certified (`welfare_certified`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-03-welfare-certified.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional** - the certification pipeline is real, but the livestock-product side of the outlet and reputation path was not fully verified in this session.

Catalog: 0 transition years, 8% premium, 1,500c/acre, 1 record, 20% audit, 6 crop ids (corn, oats, barley, sorghum, alfalfa, cover_mix) (`src/farmbench/catalog/data/certifications/certifications.json`). `recordWelfareReputation` is live from the processing sale path (prompt note; `src/farmbench/engine/reputation.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row |
| 2 | Enrolment | Fully functional | `createCertificationApplication` (fee, eligibility, persisted application) |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` gates the premium; `recordCertificationPractice` logs evidence |
| 4 | Sale resolution | Partially functional | `resolveCertificationSale` filters by crop coverage; whether livestock product sales pass a matching `cropId` for this cert was not traced (WF-F01) |
| 5 | Live vs advisory | Fully functional | audit draw, Night audit, suspend/reinstate; welfare reputation recorded at processing sale |
| 6 | Observation/alerts | Fully functional | status and days-remaining reads |
| 7 | Failure modes | Fully functional | specific paths |
| 8 | Profit/invariants | Not established | needs a run |

## Findings

### WF-F01 - Livestock outlet coverage unverified (Medium, unverified)

- Where: `src/farmbench/engine/certifications.ts#resolveCertificationSale` filters by `certificationCoversCrop(definition, cropId)`; the welfare cert lists only field crops.
- Impact: if livestock product sales do not supply a matching crop id, the 8% welfare premium cannot be earned on the livestock products it is meant to certify. If they do, the crop list is just a proxy.
- Fix (if confirmed): match welfare certification against product/species rather than crop id.
- Positive regression: a certified welfare lamb/beef sale earns the premium.
- Negative regression: an uncertified sale earns nothing.

Method: [verification.md](verification.md).
