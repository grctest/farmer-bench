# Findings and fixes — Certification auditor (program relationship)

All findings below are **source-verified** against the current `src/` tree;
arithmetic implications are labeled **source-derived**. No runtime success is
claimed, and no dispatcher probe was executed. Severity: Critical (core-loop
blocker/state corruption/harness crash/money mint), High (advertised capability
dead/materially misleading/economically exploitable/major compliance gap),
Medium (partial mechanic/hidden state/material agent friction), Low (localized
schema/document/helper drift).

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No `hire_inspector` tool: audits are seeded, so the verification counterparty has no bookable identity |
| M-1 | Medium | 4, 7 | Night audit draws repeat daily, making the effective audit probability far above the published annual rate |
| L-3 | Low | 6 | local_csa premium requires a matching outlet certification flag |

## H-1 — No `hire_inspector` tool: audits are seeded, so the verification counterparty has no bookable identity (High)

**Evidence (source-verified).** Repo-wide scan finds no `hire_inspector` name. `src/farmbench/engine/certifications.ts#certificationAuditFires` draws on the `events` stream with `audit_probability_pct/100` and the three certification tools plus `reinstate_certification` are the only provider-visible surface. `lat.md/providers.md` has no auditor identity row.

**Fix (exact file/symbol).** Decide the product contract explicitly: either add a `hire_inspector` tool that books an audit slot and posts a fee through `src/farmbench/tools/registry/certification.ts#certificationToolEntries`, or document in `lat.md/providers.md` that the auditor is a seeded process with no bookable identity and expose the seeded audit schedule in `get_certifications`.

**Positive regression scenario.** An agent can discover an audit date and, if bookable, pay a stated fee to schedule it; the seeded draw still governs outcome quality.

**Negative regression scenario.** A caller cannot force a passing audit or schedule an audit outside the published program terms.

## M-1 — Night audit draws repeat daily, making the effective audit probability far above the published annual rate (Medium)

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#certificationNightAuditKey` returns `certification_audited:<yearIndex>:<day>` (line 501), so the idempotency marker changes every night. `auditCertificationsNight` (lines 592-690) draws `certificationAuditFires` on each Night for any application with incomplete records. With a 25% published rate and ~365 nightly draws, an incomplete claim is caught with probability near 1, not 0.25.

**Fix (exact file/symbol).** Key the audit marker by application and crop year (e.g. `certification_audited:<applicationId>:<yearIndex>`), and draw once at the published audit day or a seeded day within the year; keep `lastAuditYearIndex`/`lastAuditPassed` as the persisted result in `src/farmbench/engine/certifications.ts#auditCertificationsNight`.

**Positive regression scenario.** A 25% program audits a fixed share of incomplete claims per year under a fixed seed; a clean record is never suspended.

**Negative regression scenario.** Repeated Night passes with the same marker are no-ops, and a false claim still triggers a fine and violation through `settleCertificationFraudFines`.

## L-3 — local_csa premium requires a matching outlet certification flag (Low)

**Evidence (source-verified).** src/farmbench/engine/certifications.ts#resolveCertificationSale (lines 899-915) filters active certifications for `local_csa` through `certificationOutletMatches(definition, outletCertification ?? outletRequiresCertification)`. A certified local_csa farm selling through an outlet that does not declare that program gets zero premium even though the certificate is active.

**Fix (exact file/symbol).** Publish the outlet-certification requirement in `get_certifications` and in the sale tool's result, naming the enabling channel tool when an active local_csa certificate is not paid.

**Positive regression scenario.** A local_csa sale through a matching CSA outlet pays the 12% premium; the same lot through a generic spot outlet reports a specific withhold reason.

**Negative regression scenario.** No outlet flag can be supplied by the caller to mint a premium for a non-CSA channel.

## Absent or stale symbols noted

- All six program definitions exist in `src/farmbench/catalog/data/certifications/certifications.json` with the transition/probability/premium/cost figures stated in the prompt.
- `certificationAuditFires`, `auditCertificationsNight`, `certificationRecordsComplete`, `suspendCertification`, `resolveCertificationSale`, `reinstateCertification` all exist with live callers.
- No `hire_inspector` symbol exists (H-1); this is the expected 'seeded, not booked' design gap.
