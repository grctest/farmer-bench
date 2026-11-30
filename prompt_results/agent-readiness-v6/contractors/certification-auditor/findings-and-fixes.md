# Findings and fixes — Certification auditor (program relationship) (re-run 2026-11-28)

**Verdict: Partially functional.** Six programs, seeded audits, record-completeness suspension, reinstatement and certified-sale resolution are live; there is no bookable inspector, the nightly audit marker re-draws daily, and local_csa needs an outlet flag.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Severity: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding |
|---|---|---|---|
| H-1 | High | OPEN | No hire_inspector tool: audits are seeded, so the counterparty has no bookable identity |
| M-1 | Medium | OPEN | Night audit draws repeat daily, making effective audit probability far above the published annual rate |
| L-3 | Low | OPEN | local_csa premium requires a matching outlet certification flag |

## Findings in detail

### H-1 — No hire_inspector tool: audits are seeded, so the counterparty has no bookable identity (High, OPEN)

**Evidence (source-verified).** Repo-wide scan finds no `hire_inspector` symbol in `src/` (only prompt text). `engine/certifications.ts#certificationAuditFires:477` draws on the events stream with `audit_probability_pct/100`; the certification tools plus `reinstate_certification` (`tools/registry/compliance.ts:903`) are the provider-visible surface. `lat.md/providers.md` has no auditor identity row.

**Fix (exact file/symbol).** Decide the product contract: add a `hire_inspector` tool that books a slot and posts a fee in `certificationToolEntries`, or document in `lat.md/providers.md` that the auditor is a seeded process and expose the seeded schedule in `get_certifications`.

**Positive regression scenario.** An agent can discover an audit date and, if bookable, pay a stated fee to schedule it.

**Negative regression scenario.** A caller cannot force a passing audit or schedule outside published program terms.

### M-1 — Night audit draws repeat daily, making effective audit probability far above the published annual rate (Medium, OPEN)

**Evidence (source-verified).** `engine/certifications.ts#certificationNightAuditKey:499-500` returns `certification_audited:<yearIndex>:<day>`, so the marker changes every night. `auditCertificationsNight:605-658` draws for any incomplete-record application each Night; skipped markers are day-keyed too (`:677-680`), so they never prevent the next night’s draw.

**Fix (exact file/symbol).** Key the marker by application and crop year (e.g. `certification_audited:<applicationId>:<yearIndex>`) and draw once at the published/seeded audit day; keep lastAuditYearIndex/lastAuditPassed as the result.

**Positive regression scenario.** A 25% program audits a fixed share of incomplete claims per year; a clean record is never suspended.

**Negative regression scenario.** Repeated Night passes with the same marker are no-ops; a false claim still triggers a fine.

### L-3 — local_csa premium requires a matching outlet certification flag (Low, OPEN)

**Evidence (source-verified).** `engine/certifications.ts#resolveCertificationSale:899-915` filters active local_csa certifications through `certificationOutletMatches(definition, outletCertification ?? outletRequiresCertification)`. A certified local_csa farm selling through an outlet without the program flag gets zero premium.

**Fix (exact file/symbol).** Publish the outlet-certification requirement in `get_certifications` and the sale tool result, naming the enabling channel tool when a certificate is not paid.

**Positive regression scenario.** A local_csa sale through a matching CSA outlet pays 12%; a generic spot lot reports a withhold reason.

**Negative regression scenario.** No caller-supplied outlet flag can mint a premium for a non-CSA channel.

## Now-fixed items (claimed gaps that no longer reproduce)

No stale finding was resolved: every previously reported gap still reproduces in the current source and is carried forward above.
