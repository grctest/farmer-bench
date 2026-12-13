# Local / CSA (`local_csa`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-05-local-csa.md`
Target: `prompt_results/entity-readiness/certification/local-csa/` (batch manifest routing; the prompt text names the plural `certifications/` folder).
Evidence base: **source-only**. No runtime probe (not authorized). Persona parameters recorded: seed 42, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days - **not re-run**.

## Overall verdict

**Partially functional.**

- Technical support: the certification is real, gated at the one outlet that requires it, and paid into cash; the records gate, seeded audit, Night audit, suspension and reinstatement are live.
- Economics: **not established** (no run).

Catalog row (`src/farmbench/catalog/data/certifications/certifications.json:89-110`): 0 transition years, 10% audit, 12% premium, 800 cents/acre, 1 annual record, crops `pumpkin, potato, sunflower, corn, soybean, dry_bean, alfalfa, cover_mix, canola`.

## Findings summary

| Id | Severity | One line |
|---|---|---|
| LC-01 | Medium | Premium proration divides enrolled **acres** by sale **units**; at real volumes the 12% premium collapses to fractions of a percent. |
| LC-02 | Medium | Record corroboration's field-history branch is structurally dead (`FieldHistoryEntry` has no `day`). |
| LC-03 | Low | `certificationOutletMatches` still accepts boolean `true` as matching any outlet; only tests use it, but it is a latent over-unlock. |
| LC-04 | Low | `salesView.expectedRecords` uses the bare annual requirement, not the derived multi-year expectation. |
| LC-05 | Low | `expiresAt` is never written, so `expired` status and the expiry alert are unreachable. |
| LC-06 | Low | A certified application adds its fee back as a NAV asset although the fee already left cash. |

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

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

Counts: Critical 0, High 0, Medium 2, Low 4.
