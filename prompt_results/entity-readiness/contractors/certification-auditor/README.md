# Certification auditor (`certification_auditor`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-19-certification-auditor.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Partially functional.**

The six certification programs are real (`src/farmbench/catalog/data/certifications/certifications.json`), and the audit machinery is live: `certificationAuditFires` follows the published audit probability, `auditCertificationsNight` runs in the Night pass, `certificationRecordsComplete` is a sale gate, and `suspendCertification`/`reinstateCertification` flip persisted status (`src/farmbench/engine/certifications.ts`). `resolveCertificationSale` consumes persisted status, so a certificate is not just a label.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Program identity | Fully functional | six rows: organic, organic_transitional, welfare_certified, grass_fed, local_csa, pollinator_friendly |
| 2 | Real vs recorded | Fully functional | `resolveCertificationSale` pays the premium from persisted status; suspension has downstream effect |
| 3 | Best time to engage | Partially functional | transition years in the prompt do not match the catalog (CA-F01) |
| 4 | Worst time/audit consequences | Fully functional | records gate, audit draw, suspension on failed audit |
| 5 | Booking/capacity | Fully functional | no bookable inspector tool; seeded audits only; enrollment is idempotent by application |
| 6 | Pricing/reputation | Fully functional | premiums 18/9/8/10/12/6, costs 3000/1500/1500/1200/800/1000, audit odds 25/35/20/20/10/15 - all match the catalog; caller cannot supply them |
| 7 | Service quality/gates | Fully functional | Night audit, records-complete, suspend/reinstate |

## Enhancement pass

Verdict: Partially functional -> Partially functional (unchanged). Findings:
confirmed 1, corrected 0, invalidated 0, new 0. CA-F01 re-verified against
`certifications.json` (all three named programs are `transition_years: 0`;
only organic is 3). The prompt's remaining caveats were re-checked:
no `hire_inspector` tool exists (`registry/certification.ts` exposes
`apply_certification`/`get_certifications`, `compliance.ts:961` exposes
`reinstate_certification`); the "nightly audit marker re-draws daily" caveat
was **not reproduced** - `certificationNightAuditKey` plus the yearly marker
dedupe the Night draw to one per application-year
(`certifications.ts:702-709`); `local_csa`'s outlet requirement is documented,
not a defect (`certifications.ts:243-251`; catalog description). Runtime not
re-probed.

## Findings

### CA-F01 - Transition-year documentation drift (Low)

- Where: prompt stage 3 says pollinator_friendly 2 years, welfare_certified 1, grass_fed 1; the catalog rows have `transition_years: 0` for all three (only organic is 3).
- Impact: the lead-time guidance an agent reads is wrong for three programs; it may delay enrollment unnecessarily or misunderstand eligibility.
- Fix: correct the prompt/docs to the catalog (or raise the catalog values if the intent was multi-year transition - but then the prompt's "0 transition" programs would need review).
- Positive regression: enrolling in pollinator-friendly on day 1 is allowed and the premium resolves after records complete.
- Negative regression: organic remains blocked until its 3-year transition.

Method: [verification.md](verification.md).
