# Welfare certified — entity readiness audit

Audit of the single `welfare_certified` certification for
`prompts/plan-prompt/certification-03-welfare-certified.md`, re-derived from the
current tree on 2026-12-28.

## Overall verdict

**Fully functional (source-verified and regression-tested).**

The certification is exposed, in-year reachable, state-gated, record-gated and
sale-consequential in current source. Enrolment, evidence-corroborated records,
the seeded Night audit, suspension and paid reinstatement, the 8% processor
premium (`resolveCertificationSale`), and observation surfaces are all live and
wired. All findings from the 2026-12-28 audit were re-derived against the
current tree; the open Medium/Low findings (CER-02, CER-03, CER-07, CER-11,
CER-12, CER-13, CER-14, CER-15, CER-16) and the stale test assertion (CER-08)
are now implemented and verified by
`tests/unit/entity-readiness/welfare-certified-implementation.test.ts`, with
CERT-02's livestock premium uncapped and truthful, enrolment priced on the whole
eligible acreage, direct-channel livestock sales withholding the
processor-only premium, the annual-record due day published, expiry/renewal
live, and `get_programs` exposing the certification surface. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

### Technical support

**Source-verified end to end; not runtime-probed.**

Every loop stage has a live caller in current source:

- catalog row → `certificationToolEntries` (`get_certifications`,
  `apply_certification`, `log_certification_record`) → `availableToolsForState`
- enrolment → `certificationPracticeReady` → ledger fee → `CertificationState`
- records → `certificationEvidenceCorroborated` → `recordCertificationPractice`
  → `certificationRecordsComplete`
- sale → `resolveCertificationSale` on `sell_product` / `sell_direct` /
  `send_to_processing`
- audit → `auditCertificationsNight` from Night (`settlementSweepsNight`)
- recovery → `reinstate_certification` (`compliance.ts`)
- observation → `get_certifications`, `buildObservation` (`sales.certifications`,
  `welfareCertification`), `welfareCertificationView`
- invariants → `assertCertifications` (invariant hub), cash/ledger parity

No fixed-seed dispatcher probe, live model provider, `bun test` or full check
chain was run; runtime behaviour is **not re-probed** in this pass.

**Post-implementation (2026-12-31):** the findings are now covered by
`tests/unit/entity-readiness/welfare-certified-implementation.test.ts` (14
passing tests) plus the existing `welfare-certification-livestock` (9 passing)
and `certifications-grass-fed` (29 passing) regression files. See
[verification.md](verification.md).

### Economic result

**Not demonstrated by a fixed-seed 365-day run.** Source-derived arithmetic
only: on the 40-acre opening farm the fee is 60,000 cents ($600.00) and the 8%
premium on a 60-head spent-hen cull (9,000c) is 720c, so the fee needs ~750,000c
of certified livestock sales to break even. Full detail and the volume-cap
arithmetic are in [stage-08-profit-invariants.md](stage-08-profit-invariants.md).

## Fixed audit context

| Field | Value |
|---|---|
| Seed | `welfare-certification-livestock` (the seed the committed entity test uses) — no runtime replay performed |
| Ruleset / catalog | default `loadCatalogBundle()` (shipped catalog JSON, schema_version 1) |
| Opening scenario | `buildStartingState(catalog)` — F-001 40 acres, herd H-001 layer 60 head, 10,000,000c cash |
| Horizon | 365 days, 4 playable phases/day (morning/afternoon/evening/night) + reflection |
| Evidence classes | `source-verified`, `committed-artifact`, `runtime-probed`, `historical` — only the first two appear here |

## Report contents

- [verification.md](verification.md) — method, anchors, what was and was not run
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [stage-01-identity-catalog.md](stage-01-identity-catalog.md)
- [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md)
- [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md)
- [stage-04-sale-resolution.md](stage-04-sale-resolution.md)
- [stage-05-live-vs-advisory.md](stage-05-live-vs-advisory.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Finding status at a glance

| Id | Severity | Status | One-line |
|---|---|---|---|
| CER-01 | High | Resolved | sale observation derives `recordsComplete` from the gate |
| CER-02 | Medium | Resolved | livestock premium uncapped with truthful basis; enrolment bills the whole eligible acreage |
| CER-03 | Medium | Resolved | expected records and completeness share one year rule |
| CER-04 | High | Resolved | certification tool surface registered and provider-visible |
| CER-05 | High | Resolved | evidence-free record call rejected |
| CER-06 | High | Resolved | single transitional definition |
| CER-07 | Medium | Resolved | annual-record deadline published; welfare card names the next enabling tool |
| CER-08 | Low | Resolved | test assertion matches the current basis string |
| CER-09 | High | Resolved | `transition_years: 0` makes the 8% premium in-year reachable |
| CER-10 | High | Resolved | `recordWelfareReputation` has a live caller and moves processor standing |
| CER-11 | Medium | Resolved | `expiresAt` written; expiry/renewal lifecycle live |
| CER-12 | Low | Resolved | duplicate evidence rows refused and deduped |
| CER-13 | Medium | Resolved | processor-only gate enforced on `sell_direct` and explicit outlets |
| CER-14 | Low | Resolved | withheld-premium notice names the cause-specific enabling tool |
| CER-15 | Low | Resolved | `get_programs` exposes the certification surface |
| CER-16 | Low | Resolved | lapsed suspension drops the reinstatement deadline |
