# Pollinator friendly (`pollinator_friendly`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-06-pollinator-friendly.md`
Target: `prompt_results/entity-readiness/certification/pollinator-friendly/` (batch manifest routing; the prompt text names the plural `certifications/` folder).
Evidence base: **source-only**. No runtime probe (not authorized). Persona parameters: seed 42, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days - **not re-run**.

## Overall verdict

**Partially functional.**

- Technical support: enrolment, records, seeded audit, Night audit, sale premium and observation are wired, and the low-drift/habitat predicates are live callers. But the enrolment evidence can be satisfied by caller-authored artifacts, completed evidence silently stops counting after harvest, and the premium proration is unit-broken.
- Economics: **not established** (no run).

Catalog row (`src/farmbench/catalog/data/certifications/certifications.json:112-133`): 0 transition years, 15% audit, 6% premium, 1,000 cents/acre, 1 annual record, crops `sunflower, canola, pumpkin, dry_bean, alfalfa, cover_mix, soybean`.

## Findings summary

| Id | Severity | One line |
|---|---|---|
| PF-01 | Medium | Enrolment evidence is caller-attestable: a free-text `file_log_entry` action containing "habitat", or caller-declared spray ticket fields (`bufferM`, `stopRule`, `readBack.confirmed`), satisfy the gate without state-derived drift or habitat truth. |
| PF-02 | Medium | The low-drift and habitat predicates read `field.cropStand`, which harvest clears; completed evidence on a field stops counting after harvest even though `fieldHistory` records the crop. |
| PF-03 | Medium | Premium proration divides enrolled acres by sale units (shared root cause). |
| PF-04 | Medium | Record corroboration's field-history branch is structurally dead (shared root cause). |
| PF-05 | Low | `cover_mix` is a certified crop but has no sale outlet, so it can never carry the premium. |
| PF-06 | Low | Apiary/hive state has no effect on the pollinator certification (the catalog documents this as not simulated). |
| PF-07 | Low | Observation `expectedRecords` ignores the derived expectation; `expiresAt` is never written; the fee is double-counted in NAV. |

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and catalog | Fully functional | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) |
| 2 | Enrolment and eligibility | Partially functional | [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md) |
| 3 | Record and practice duties | Partially functional | [stage-03-record-duties.md](stage-03-record-duties.md) |
| 4 | Sale or payment resolution | Partially functional | [stage-04-sale-resolution.md](stage-04-sale-resolution.md) |
| 5 | Live path versus advisory | Fully functional | [stage-05-live-path.md](stage-05-live-path.md) |
| 6 | Observation and alerts | Partially functional | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) |
| 7 | Failure modes and recovery | Fully functional | [stage-07-failure-modes.md](stage-07-failure-modes.md) |
| 8 | Profit, invariants and repeatability | Not established | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) |

Counts: Critical 0, High 0, Medium 4, Low 3.
