# Certification auditor (`certification_auditor`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-19-certification-auditor.md`
Evidence base: **source-verified** only; no runtime probe, no test suite, no live provider. Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. Not executed.

## Overall verdict

**Partially functional (technical).** The program relationship is real: six catalog programs plus the one-season transitional profile, transition clocks, state-gated enrollment, dated records corroborated against completed work, seeded Night audits, suspension and paid reinstatement, and certified premiums applied to sale prices. The gaps are fraud-evasion through duplicate records (CERT-01), a misleading audit-schedule readout (CERT-02), and the local_csa outlet flag reaching only one sale path (CERT-03).

**Economic result: not established.** Cost plus audit risk versus premium was not measured; no fixed-seed run was performed.

Discovery note: there is no `hire_inspector` tool (grep of `src/` and `lat.md/` finds none). Audits are seeded from the run seed and cannot be booked - this is the documented design, not a missing identity by accident. The inspector is absent as a provider, so the counterparty is a program/audit process rather than a person.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, service ID, discovery | Partially functional | six programs loaded (`catalog/data/certifications/certifications.json`); tool set registered once; no inspector (CERT-05) |
| 2 | Does vs records | Functional | `resolveCertificationSale` pays a premium into price; suspension mutates status |
| 3 | Best time to engage | Partially functional | transition clocks enforced; audit-schedule readout misleading (CERT-02) |
| 4 | Worst time and audit consequences | Functional | incomplete records withhold premium and can suspend |
| 5 | Booking, lead time, capacity | Functional | idempotent enrollment, integer fee, no invented capacity |
| 6 | Pricing and reputation | Partially functional | catalog premium/cost authorities; local_csa outlet gap (CERT-03) |
| 7 | Service quality and gates | Functional | Night audit runs; `suspendCertification`/`reinstate_certification` flip persisted status |
| 8 | Cancellation, penalties, failure | Functional | expiry, suspension, reinstatement with fee; no mint |
| 9 | Interactions | Functional | records corroborated against field/herd work; no inventory mutation |
| 10 | Settlement, ledger, NAV | Partially functional | fee posts once; NAV proxy add/subtract of the same fee (CERT-07) |
| 11 | Standing and reputation | Functional (neutral, documented) | premium only; no reputation band in the certification path |
| 12 | Profit and repeatability | Not established | no fixed-seed run |
| 13 | Invariants and durability | Functional | `invariants-extra.ts#assertCertifications` |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| CERT-01 | High | Duplicate certification records satisfy completeness and evade the audit |
| CERT-02 | Medium | Audit-schedule readout lists per-day draws, overstating the once-per-year Night audit |
| CERT-03 | Medium | `local_csa` outlet flag is forwarded by only one sale path |
| CERT-04 | Low | `certificationExpectedRecords` and `certificationRecordsComplete` disagree on counted years |
| CERT-05 | Low | No `hire_inspector` tool; audits are seeded only (documented gap) |
| CERT-06 | Low | Prompt-stated transition years differ from the catalog for welfare/grass_fed/pollinator |
| CERT-07 | Low | Certification NAV adds/subtracts the already-expensed fee |
| CERT-08 | Low | `reinstateCertification` sets `lastAuditPassed: true` while records may still be incomplete |

Full detail: `findings-and-fixes.md`.

## Evidence legend

- **source-verified** - read from current source in this workspace.
- **committed-artifact** - a checked-in document or baseline, not current behaviour by itself.
- **runtime-probed** - an authorized dispatcher run; **none in this audit**.
- **historical** - an older report or prompt premise; used only as a pointer.

## Files

`README.md` (index), `stage-01-identity-discovery.md` ... `stage-13-invariants-durability.md`, `findings-and-fixes.md`, `verification.md`.
