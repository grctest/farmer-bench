# Stage 1: Identity and catalog

This document audits the **identity and catalog** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Public tool / schema | `get_certifications` phase `*`, read-only (`tools/registry/certification.ts:337-439`); catalog definitions via `definitionsFrom:31-38` | source-verified |
| Catalog row | `catalog/data/certifications/certifications.json:112-131` — id `pollinator_friendly`, `pollinator`, 6% premium, 1000¢/acre fee, 1 annual record, 7 covered crops | source-verified |
| Reachability predicate | `certificationUnreachableThisRun` `certifications.ts:176-181` — `0*365 > 365-day` is false for all reachable days | source-verified |
| Status derivation | `certificationStatus:69-95` / `certificationStatusFromState:104-130`; `certified` at enrolment for zero transition | source-verified |
| Enrolment seq | `createCertificationApplication:697-734` precomputes `certifiedAt` from `transition_years` | source-verified |
| Persistence / invariant | `extendedSystems.certifications.applications`; `assertCertifications` `invariants-extra.ts:804-840` | source-verified |
| Observation | `credentials.certifications` `observe-views.ts:918-1016`; no payment day exists in source | source-verified |

## Gate assessment

Exposed: the catalog row loads once (no duplicate id in `certifications.json`) and `get_certifications` publishes it with `reachableThisRun:true`. Reachable/executed: not a tool-loop stage; identity is consumed by every later stage. Effective: zero transition makes the in-year premium claim possible. Evidence: source-verified.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Public tool / schema | `get_certifications` | source-verified |
| Catalog row | `catalog/data/certifications/certifications.json:112-131` | source-verified |
| Reachability predicate | `certificationUnreachableThisRun` | source-verified |
| Status derivation | `certificationStatus:69-95` | source-verified |
| Enrolment seq | `createCertificationApplication:697-734` | source-verified |
| Persistence / invariant | `extendedSystems.certifications.applications` | source-verified |
| Observation | `credentials.certifications` | source-verified |

## Findings raised by this stage

None.

## Now-fixed / resolved (not current defects)

- **PF-01 (prior report) — RESOLVED.** The catalog row now has `transition_years: 0` (`certifications.json:115`), so `certificationUnreachableThisRun` (`:176-181`) is false at every reachable day and `createCertificationApplication` sets `status:'certified'` immediately (`:718-722`). The former Critical 2-year-unreachable finding is removed.
- **Prior PF-04 (hidden per-year requirement) — RESOLVED.** `get_certifications` now publishes `annualRecordRequirement` and `expectedRecords` (`tools/registry/certification.ts:356-405`), so the per-year duty is disclosed; only the enrolment payload gap remains (reissued as PF-N4/Low).
- **Prior PF-05 (no certification slice in compact observation) — RESOLVED.** `credentials.certifications` is now emitted with status, `recordsComplete`, crops and `enablingTool` (`observe.ts:1538-1572`, `observe-views.ts:918-1016`); no payment-day field exists because the premium is sale-time, not a dated payment.
- **Prior PF-06 (stale prior findings) — RESOLVED** by this rewrite; current findings cite only symbols present in the current tree.
