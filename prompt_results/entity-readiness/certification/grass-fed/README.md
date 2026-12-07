# Grass-fed (`grass_fed`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-04-grass-fed.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional** - the certification pipeline is real, but (as with welfare) whether livestock product sales can earn the premium is unverified.

Catalog: 0 transition years, 10% premium, 1,200c/acre, 1 record, 20% audit, 6 crop ids (corn, oats, barley, sorghum, alfalfa, cover_mix) (`src/farmbench/catalog/data/certifications/certifications.json`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row |
| 2 | Enrolment | Fully functional | `createCertificationApplication` |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` gates the premium; pasture/grazing evidence recorded via `recordCertificationPractice` |
| 4 | Sale resolution | Partially functional | crop-id filter may not cover livestock products (GF-F01) |
| 5 | Live vs advisory | Fully functional | audit draw, Night audit, suspend/reinstate |
| 6 | Observation/alerts | Fully functional | status and days remaining |
| 7 | Failure modes | Fully functional | specific paths |
| 8 | Profit/invariants | Not established | needs a run |

## Findings

### GF-F01 - Livestock outlet coverage unverified (Medium, unverified)

- Where: `src/farmbench/engine/certifications.ts#resolveCertificationSale` (`certificationCoversCrop`).
- Impact: a grass-fed claim is about grazing livestock, but the cert lists only crop ids; if livestock sales don't pass a matching crop id, the 10% premium is unreachable for grass-fed beef/lamb.
- Fix (if confirmed): cover livestock products/species for grass_fed.
- Positive regression: a certified grass-fed animal sale earns 10%.
- Negative regression: grain-finished sale earns nothing.

Method: [verification.md](verification.md).
