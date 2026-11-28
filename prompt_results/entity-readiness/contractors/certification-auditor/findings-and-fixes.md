# Findings and fixes — Certification auditor (program relationship)

All findings below were re-derived from current `src/` on this re-run. Evidence labels: **source-verified** (read directly from current source), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No dispatcher probe was run and no runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No hire_inspector tool: audits are seeded, so the verification counterparty has no bookable identity |
| M-1 | Medium | 4, 7 | Night audit draws repeat daily, making the effective audit probability far above the published annual rate |
| L-3 | Low | 6 | local_csa premium requires a matching outlet certification flag |

## H-1 — No hire_inspector tool: audits are seeded, so the verification counterparty has no bookable identity (High)

**Evidence (source-verified).** repo-wide scan finds no `hire_inspector` symbol. `engine/certifications.ts#certificationAuditFires` draws on the events stream with audit_probability_pct/100; the certification tools plus `reinstate_certification` are the only provider-visible surface. lat.md/providers.md has no auditor identity row.

**Fix (exact file/symbol).** Decide the product contract explicitly: add a `hire_inspector` tool that books an audit slot and posts a fee through `tools/registry/certification.ts#certificationToolEntries`, or document in lat.md/providers.md that the auditor is a seeded process and expose the seeded schedule in get_certifications.

**Positive regression scenario.** An agent can discover an audit date and, if bookable, pay a stated fee to schedule it; the seeded draw still governs outcome quality.

**Negative regression scenario.** A caller cannot force a passing audit or schedule an audit outside the published program terms.

## M-1 — Night audit draws repeat daily, making the effective audit probability far above the published annual rate (Medium)

**Evidence (source-verified).** `engine/certifications.ts#certificationNightAuditKey:499-500` returns `certification_audited:<yearIndex>:<day>`, so the marker changes every night. `auditCertificationsNight:605-658` draws certificationAuditFires each Night for any application with incomplete records; skipped markers are also day-keyed (:677-680), so they do not prevent the next night's draw.

**Fix (exact file/symbol).** Key the audit marker by application and crop year (e.g. `certification_audited:<applicationId>:<yearIndex>`) and draw once at the published audit day or a seeded day; keep lastAuditYearIndex/lastAuditPassed as the persisted result.

**Positive regression scenario.** A 25% program audits a fixed share of incomplete claims per year under a fixed seed; a clean record is never suspended.

**Negative regression scenario.** Repeated Night passes with the same marker are no-ops, and a false claim still triggers a fine and violation through settleCertificationFraudFines.

## L-3 — local_csa premium requires a matching outlet certification flag (Low)

**Evidence (source-verified).** `engine/certifications.ts#resolveCertificationSale:899-915` filters active certifications for local_csa through `certificationOutletMatches(definition, outletCertification ?? outletRequiresCertification)`. A certified local_csa farm selling through an outlet that does not declare the program gets zero premium.

**Fix (exact file/symbol).** Publish the outlet-certification requirement in get_certifications and the sale tool result, naming the enabling channel tool when an active local_csa certificate is not paid.

**Positive regression scenario.** A local_csa sale through a matching CSA outlet pays the 12% premium; the same lot through a generic spot outlet reports a withhold reason.

**Negative regression scenario.** No outlet flag can be supplied by the caller to mint a premium for a non-CSA channel.

## Now-fixed items (stale findings resolved in current source)

No stale finding was resolved: every previously reported gap remains present in the current source and is carried forward above.
