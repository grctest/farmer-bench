# Grass-fed (`grass_fed`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-04-grass-fed.md`
Target: `prompt_results/entity-readiness/certification/grass-fed/` (batch manifest routing; the prompt text names the plural `certifications/` folder).
Evidence base: **source-only**. No runtime probe (not authorized). Persona seed / ruleset / scenario / horizon recorded as `seed 42`, ruleset `realism_v1`, opening scenario `standard` diversified farm, horizon 365 days - **not re-run**, so every claim below is source-verified or committed-artifact only.

## Overall verdict

**Partially functional.**

- Technical support: the certification lifecycle is real and wired end to end (enrolment, fee posting, records gate, seeded audit, Night audit, suspension, reinstatement, sale premium, observation, invariants, NAV).
- Economics: **not established**. No fixed-seed run was executed; generic reference profitability proves nothing for this entity.

Catalog row (`src/farmbench/catalog/data/certifications/certifications.json:76-87`): transition 0 years, 20% audit, 10% premium, 1,200 cents/acre, 1 annual record, crops `corn, oats, barley, sorghum, alfalfa, cover_mix`.

## Findings summary

| Id | Severity | One line |
|---|---|---|
| GF-01 | High | Livestock product sales pass `productId` as `cropId`; `grass_fed` covers only six crops, so beef/lamb/milk can never earn the grass-fed premium while unrelated corn/alfalfa sales can. |
| GF-02 | Medium | Premium proration divides enrolled **acres** by sale **units** (bu/lb/head), collapsing a 10% premium to fractions of a percent at real volumes. |
| GF-03 | Medium | Record corroboration's field-history branch is structurally dead: `FieldHistoryEntry` has no `day`, so only completed work orders or herd procedures can back a record. |
| GF-04 | Medium | The grass-fed record duty is generic: any corroborated field/herd work counts; there is no pasture/grazing-specific record predicate. |
| GF-05 | Low | `expiresAt` is never written at enrolment, so the `expired` status, re-enrolment after expiry and the certification-expiry alert are unreachable. |
| GF-06 | Low | `apply_certification` accepts `acres` up to total farm acres, not eligible-crop acres, and the fee is charged on all of them. |
| GF-07 | Low | `salesView` reports `expectedRecords` as the bare annual requirement, not `certificationExpectedRecords`, under-reporting multi-year duties. |
| GF-08 | Low | A certified application adds its full fee back as a NAV asset (`certificationNavCents`) although the fee already left cash as an expense. |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Method and evidence classes: [verification.md](verification.md).

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and catalog | Fully functional | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) |
| 2 | Enrolment and eligibility | Fully functional | [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md) |
| 3 | Record and practice duties | Partially functional | [stage-03-record-duties.md](stage-03-record-duties.md) |
| 4 | Sale or payment resolution | Partially functional | [stage-04-sale-resolution.md](stage-04-sale-resolution.md) |
| 5 | Live path versus advisory | Fully functional | [stage-05-live-path.md](stage-05-live-path.md) |
| 6 | Observation and alerts | Partially functional | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) |
| 7 | Failure modes and recovery | Fully functional | [stage-07-failure-modes.md](stage-07-failure-modes.md) |
| 8 | Profit, invariants and repeatability | Not established | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) |

Counts: Critical 0, High 1, Medium 3, Low 4.
