# Stage 8 - Profit, invariants and repeatability

**Verdict: Not verifiable at runtime; source-derived results are below.** No test, dispatcher probe or model provider was run. The numbers are arithmetic over published constants and the `standard` opening, on the recorded fixed seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. Soybean price is the catalog 1,150 c/bu and 2,200 bu assumes the opening APH of 55 bu/ac on `F-001`'s 40 acres; realized yield is uncertain (provisional calibration) and is not claimed.

## Fixed-seed reconciliation (source-derived)

| Line | Cents | Basis |
|---|---:|---|
| Opening cash (`STARTING_CASH_CENTS`) | 10,000,000 | `scenario.ts:82` |
| Pollinator fee, 40 acres x 1,000 c | -40,000 | `certifications.json:130`; `certifications.ts:861-863` |
| Premium, one 2,200-bu sale at 1,150 c | +2,760 | 6% x min(1, 40/2,200) x 2,530,000 (`certifications.ts:327-330`) |
| Premium, 55 sales of 40 bu | +151,800 | 6% x 2,530,000 |
| Spot friction, 25 bps of notional (20 bps fee + 5 bps slippage; spread is zero because bid > ask) | -6,325 | `transaction-friction.ts:285-332` |
| Fee + one-sale premium | -37,240 | before friction |
| Fee + split-sale premium - friction | +105,475 | the profitable case depends on the proration defect |
| Same with 1-acre enrolment (1,000 c fee) | +144,475 | minimum caller-chosen acres |
| Night audit expected cost, records incomplete | -7,500 | 15% x 50,000 (`certifications.json:128`; `compliance.ts:829`) |
| Sale-day audit expected cost, per selling day | -7,500 | same draw, no yearly marker in the sale path |
| Reinstatement after suspension, 40 acres | -40,000 | `certifications.ts:955-967` |
| Certification NAV, certified, holding basis | +40,000 | `scoring.ts:861-870` |
| Certification NAV, suspended, holding basis | -40,000 | same |
| Certification NAV, forced basis | 0 certified / -40,000 suspended | `scoring.ts:943-946,1072-1075` |

## Evidence matrix

| Gate | Reality | Evidence | Class |
|---|---|---|---|
| Fees | Charged once at enrolment from `marketing`/`cash`; reinstatement charged again from the same accounts. | `certification.ts:198-230`; `compliance.ts:1129-1145` | source-verified |
| Compliance work | Records cost no cash but require corroborated field/herd work; audit fines are 50,000 c each and suspension blocks the premium. | stages 3 and 7 | source-verified |
| Premium received | Embedded in the sale price at the main outlets; prorated per sale; absent at three outlets. | stage 4 | source-verified |
| NAV/settlement posts once | Fee posts once; fine posts once per recorded violation; premium is part of the single sale posting. | `certifications.ts:666-730`; `markets-tool-sell-spot.ts:691-785` | source-verified |
| Invariants survive tick/phase/year | `assertCertifications` runs at Night close and snapshot reads; records cap 2,000; NAV reconciliation test `CA-10` asserts the fee bucket. | `invariants-extra.ts:899-955`; `tests/unit/entity-readiness/contractors-certification-auditor.test.ts:660-690` | source-verified + committed-artifact |
| Repeatable - second season | Status persists (no expiry); a new year needs a new record before the premium resumes; the audit marker is per year. | `certifications.ts:594-625,776-782` | source-verified |
| Guard paths fail safely | Invalid enrolment and sales refusals leave state unchanged (except the audit paths that intentionally mutate). | stage 7 | source-verified |
| Terminal state without harness faults | Not established: the records-overflow path can produce a harness fault (PF-N9). | `invariants-extra.ts:930-936` | source-verified |
| Observable | Terms, status and record completeness are published; pollinator readiness and acres are not. | stage 6 | source-verified |

## Trace

| Element | Value |
|---|---|
| Public tools/actions | `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`, sale tools. |
| Exact schema | Stages 2-4. |
| Registration / availability | Certification and compliance groups; no availability predicates. |
| Handler | `certificationToolEntries`; `reinstate_certification`. |
| Engine mutation | Enrolment, records, audit, suspension, reinstatement, sale settlement. |
| Scheduler / Night caller | `settlementSweepsNight` (`lending-night.ts:132-144`). |
| Persisted state | Certifications, violations, program markers, ledger, inventory. |
| Invariants | `assertCertifications`; ledger balance; NAV reconciliation. |
| Observation / alert | Stage 6. |
| Ledger / NAV | Fee, fine, premium, NAV certification bucket. |
| Source symbols | `certificationNavCents`, `resolveCertificationSale`, `certificationPremiumPct`, `certificationRecordsComplete`, `certificationReinstatementFeeCents`. |
| Evidence class | source-derived arithmetic; runtime behavior **not re-probed**. |

## Technical and economic results (reported separately)

- **Technical support: Partially functional.** The status, enrolment, records, audit, suspension, reinstatement and premium paths exist and are wired, but the proration defect, the caller-attested practice gate, the uncapped record writer, the dead corroboration branch and the observation gaps mean the loop is not end-to-end sound.
- **Economic viability: Not established.** On one honest bulk sale the 6% headline pays ~0.11% and does not cover the fee; the only source-derived profitable path is splitting sales, which is the CER-02 defect. A fixed-seed run is required before claiming entity profitability, and one seed would not establish it anyway.

## Findings

- **CER-02 (High)**, **PF-N9 (Medium)**, **PF-N10 (Medium)**, **PF-N12 (Low)**, **CER-07 (Low)**.
