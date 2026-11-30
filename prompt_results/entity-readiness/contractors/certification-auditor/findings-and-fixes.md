# Findings and fixes — Certification auditor (program relationship) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Six programs, seeded audits, suspension, reinstatement and certified-sale resolution re-verified live. Economic result: No profitability claim; there is no bookable inspector identity.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`.

## Open findings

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


## Resolved since the prior audit

No stale finding was resolved: every previously reported gap still reproduces in the current source and is carried forward above.



## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: No bookable inspector; nightly audit marker re-draws daily; `local_csa` needs an outlet flag. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
