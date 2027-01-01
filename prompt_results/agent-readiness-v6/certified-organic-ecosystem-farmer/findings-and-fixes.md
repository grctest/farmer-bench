# Findings and fixes

Re-derived from the current source tree on 2026-12-28 for `prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md`. Evidence class: `source-verified`. No dispatcher or test run was performed.

Ranking: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

---

## High

### COEF-01 — Certification annual audit latches on the first incomplete Night (immediate suspension risk)

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/engine/certifications.ts#auditCertificationsNight` (line 839), `#certificationAuditDecision` (697), `#certificationAuditFires` (654); live Night caller `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (153).
- **What happens**: on the first Night after a zero-transition certification becomes `certified`, records are necessarily incomplete (no completed work order yet, or the agent has not filed the two records). The helper immediately computes the one annual seeded draw. For `organic_transitional` (35% per year) it suspends the claim for 365 days and posts a 50,000c fraud fine on that first Night. When the draw misses, the `...:skipped` marker is permanently latched for the year, so filing records afterwards never re-arms the audit. The agent receives no warning that the annual audit is resolved the same night the claim is created.
- **Why High**: a legitimate zero-transition claim can be suspended (losing the full season of premium) before the agent has any in-game opportunity to file its two required records; the outcome is decided before the compliance action the player is meant to perform.
- **Fix**: in `auditCertificationsNight`, defer the annual draw until after a record grace window (for example, the Night after `startedAt.day + definition.annual_record_requirement` or the last Night of the crop year), or only audit an application once its first year is complete. In `certificationAuditDecision`, do not latch a `skipped` outcome until the audit window has genuinely passed. The same deferral must be shared by `resolveCertificationSale` (or the sale path must call the same dated decision) so the sale audit cannot pre-empt the window.
- **Regression scenarios**:
  - *Positive*: apply `organic_transitional` on day 1 with no records; the Night of day 1 records no audit decision; after filing two corroborated records and completing the year, the audit runs once and passes.
  - *Negative*: apply day 1, let the record window expire without records, then run the audit Night; the seeded draw fires, suspends the claim and posts exactly one 50,000c fine.

### COEF-02 — Certification record evidence can be double-counted (one work order satisfies all annual records)

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/engine/certifications.ts#certificationRecordsComplete` (614), `#certificationEvidenceCorroborated` (557), `#recordCertificationPractice` (985); `src/farmbench/tools/registry/certification.ts#log_certification_record` (249).
- **What happens**: `certificationRecordsComplete` counts rows in `application.records` per year with no uniqueness check. `certificationEvidenceCorroborated` accepts any completed work order on the same field with matching `dueDay`/`dueYearIndex`, and `recordCertificationPractice` appends the same evidence repeatedly. An agent can call `log_certification_record` twice with the same `(fieldId, day, yearIndex)` to satisfy the `annual_record_requirement: 2` of `organic_transitional` from one completed field operation, so the completeness gate (and therefore the right to the 9% premium) never reflects two actual records.
- **Why High**: major compliance gap; the record requirement is economically meaningful only if one completed field operation cannot be reused indefinitely.
- **Fix**: reject an evidence triple matching an existing record in `recordCertificationPractice` (return `DUPLICATE_RECORD` from `log_certification_record`), and/or have `certificationRecordsComplete` count distinct corroborated work-order ids in `certificationEvidenceCorroborated`. Add a unique-record invariant to `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts#assertCertifications`).
- **Regression scenarios**:
  - *Positive*: complete two distinct field operations on different days, file one record for each, assert `recordsComplete === true` and the premium pays.
  - *Negative*: complete one field operation and call `log_certification_record` twice with the same field/day/year; the second call is rejected with `DUPLICATE_RECORD`, `recordsComplete` stays false, and `resolveCertificationSale` pays 0%.

---

## Medium

### COEF-03 — Ecosystem stacking/duplicate guards check only the start year, so multi-year contracts do not block next-season enrollment

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict` (398), `#ecosystemEnrollmentDuplicate` (412), `#ecosystemEnrollmentGuards` (432).
- **What happens**: both guards compare `record.startedYearIndex === yearIndex`. A 3–5 year catalog enrollment created in year 0 is still active (`ecosystemRecordActive`) through `endsYearIndex`, but in year 1 a second enrollment on the same field (or the same program) is allowed because the start year differs. The prompt explicitly asks for a repeatable second filing/credit cycle and stacking-conflict safety.
- **Why Medium**: in-year behavior is unaffected, but the second-season cycle silently drops the one-claim-per-field-year contract protection.
- **Fix**: key active-record conflict on whether the existing contract covers the target year, e.g. `yearIndex >= record.startedYearIndex && yearIndex <= (record.endsYearIndex ?? record.startedYearIndex)` (or `!ecosystemRecordExpired`), and apply the same membership in `ecosystemEnrollmentDuplicate`.
- **Regression scenarios**:
  - *Positive*: enroll `eco-water-quality` (3-year) on `F-001` in year 0; roll to year 1 and assert the record is still active and blocks a different program on the same field.
  - *Negative*: enroll a one-year `enroll_ecosystem_market_season` record in year 0; at its expiry in year 1 a new enrollment on the field is allowed.

---

### COEF-04 — Annual `enroll_ecosystem_market` accepts caller-forged acres and missing practice evidence

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/tools/registry/advanced-systems.ts#enroll_ecosystem_market` (2089) versus `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (1518); `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` (325), `#ecosystemEvidenceValid` (280).
- **What happens**: the annual tool computes `ecosystemFieldPracticeEligible` but rejects only `no_field` and `unknown_field`; `acres_exceed_field` and uncorroborated practice reasons are returned as a soft `pendingEvidence` field and the record is persisted and the per-acre registry fee is charged. `ecosystemEvidenceValid` later rejects any verification where `record.acres > field.acres`, so the money is spent on an enrollment that can never verify. The season path correctly requires `eligibility.ok`.
- **Why Medium**: caller-controlled quantity is accepted at the write boundary and only fails one tool call later; wasted fee and hidden dead-end.
- **Fix**: reject the annual path on any `eligibility.reasons` (mirroring the season path), or clamp `acres` to `field.acres` and return `FIELD_PRACTICE_INELIGIBLE` with the exact reasons; publish the field's eligible acreage in the error.
- **Regression scenarios**:
  - *Positive*: enroll `eco-carbon-cover` with `acres: 40` on the 40 ac field and a completed `plant` work order; record is created and can be verified.
  - *Negative*: call `enroll_ecosystem_market` with `acres: 100`; reject with `FIELD_PRACTICE_INELIGIBLE`, no registry fee is posted and no record is created.

### COEF-05 — One malformed verification call permanently rejects a paid ecosystem enrollment for the year

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` (758), `#verifyEcosystemCreditsForYear` (651); `src/farmbench/tools/registry/advanced-systems.ts#verify_ecosystem_credits` (2299).
- **What happens**: `verify_ecosystem_credits` echoes its `fieldId`/`loggedActions`/`practice` evidence into `verifyEcosystemCreditsFromState`. A typo (a wrong field id, the wrong practice string, or a missing corroborated log action) causes the record to be persisted with `status: 'rejected'`, `creditsIssued: 0` and `lastVerificationYearIndex: currentYear`. The first guard of `verifyEcosystemCreditsFromState` only allows re-verification when `status === 'rejected' && lastVerificationYearIndex !== state.clock.yearIndex`, so the record can never verify again this season. Recovery requires a fresh enrollment (another registry fee).
- **Why Medium**: a single caller typo permanently destroys a paid enrollment despite the state being correct, and the tool does not disclose that it latched.
- **Fix**: distinguish malformed/absent caller evidence (reject with no state change and a specific `INVALID_EVIDENCE` code) from a genuine practice failure (`practiceVerified: false`). Only latch the annual rejection on the substantive practice check; leave evidence-mismatch verifications retryable in the same year (the one-per-year/settlement once-keys still prevent duplicate credit).
- **Regression scenarios**:
  - *Positive*: enroll and verify with the correct field/practice/logged action; status `verified`, credits issued once.
  - *Negative*: verify with a wrong `field_id`; call is rejected without changing `status`/`lastVerificationYearIndex`; a corrected re-verify in the same year succeeds.

### COEF-06 — `get_ecosystem_markets` returns no program catalogue or enabling tool, and observation points only at the annual enrollment path

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/tools/registry/advanced-systems.ts#get_ecosystem_markets` (322); `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue` (122).
- **What happens**: the primary ecosystem read returns only `records`, `totalNavCents` and `totalPendingClawbackCents`. An agent with no records sees no program ids, eligible crops, practices, rates, fees, or `enablingTool`. The only program listing is inside `get_observation`'s `sales.ecosystemPrograms`, which names `enroll_ecosystem_market` (3–5 year catalog term) as the only enabling tool and never mentions the one-season `enroll_ecosystem_market_season` path the persona must use to settle within 365 days.
- **Why Medium**: material discovery friction for the persona's central action, and a misleading single enabling hint.
- **Fix**: add `availablePrograms` (id, kind, practice, eligible crop ids, credit rate, credit price, registry fee, `contractYears`, both enabling tools and which one settles in-season) to `get_ecosystem_markets`, and in `ecosystemProgramCatalogue` add `seasonEnablingTool: 'enroll_ecosystem_market_season'` / `seasonContractYears: 1`.
- **Regression scenarios**:
  - *Positive*: a fresh state calls `get_ecosystem_markets` and receives all three programs with eligibility and both enrollment tool names.
  - *Negative*: verify no program appears whose practice is not accepted by `ecosystemPracticeEligible` and that every returned enabling tool resolves via `findTool`.

### COEF-07 — `get_profit_levers` omits the persona's onboarding levers

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/engine/profit-opportunities.ts` (levers table, lines ~365-395; availability switch ~647-695); `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers` (21).
- **What happens**: the levers list has `sell_ecosystem_credits` (only after a record is verified/unsettled) and `sell_certified_produce` (only after a credential is certified). It has no lever for `apply_certification`, `log_certification_record`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `apply_eqip_preapproval`, `file_acreage_report` or `close_program_documents`. A text-only agent following `get_profit_levers` cannot discover how to begin the certification/ecosystem/program loop.
- **Why Medium**: the lever surface is specifically the persona's discovery path and currently starts mid-loop.
- **Fix**: add lever rows with availability predicates and enabling tools (certification application listed when no active application exists; record filing when a certified application is incomplete; season ecosystem enrollment when a field has no active record; verify when an enrollment is pending; FSA filing/closure in the program levers list).
- **Regression scenarios**:
  - *Positive*: fresh state lists `apply_certification` and `enroll_ecosystem_market_season`; after enrollment and verification the verify/settle levers appear and the enrollment lever disappears.
  - *Negative*: a lever whose predicate is false never appears; every returned tool is a registered, provider-visible tool.

### COEF-08 — Certification `expiresAt` is never produced: expiry surfaces are dead and certification is perpetual

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/engine/certifications.ts#createCertificationApplication` (946) never sets `expiresAt`; read by `certificationStatus` (79), `certificationStatusFromState` (114), `complianceRequirements` (in `src/farmbench/engine/compliance.ts`, 1036); advertised by `src/farmbench/engine/observe-alerts.ts` (`certification_expiry`, ~960) and `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` (~317).
- **What happens**: no code writes `CertificationApplicationState.expiresAt`. `certification_expiry` deadlines, expiry alerts and the `apply_certification` "expired" re-enrollment route are therefore unreachable; a certified claim never expires and the "second cycle" requires no renewal.
- **Why Medium**: partial mechanic / advertised capability dead; the repeatable-cycle requirement has no renewal state.
- **Fix**: set `expiresAt` in `createCertificationApplication` when the definition is certified (for example `certifiedAt + 365` days), let `certificationStatus` flip to `expired`, and keep `apply_certification` accepting an expired application for re-enrollment. If perpetual certification is the intended design, delete the `expiresAt` branches and the `certification_expiry` deadline/alert instead.
- **Regression scenarios**:
  - *Positive*: certify `organic_transitional` on day 100; on day 465 the status reports `expired`, the expiry deadline is visible, and `apply_certification` can re-enroll.
  - *Negative*: a non-expiring definition never reports a spurious expiry and its `certification_expired` alert is absent.

---

## Low

### COEF-09 — `complianceRequirements` certification row never clears and uses the stored status

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/engine/compliance.ts#complianceRequirements` (977, certification loop at ~1028-1044).
- **What happens**: every certification application yields a `certification:<id>` row unconditionally, using `application.status` (stored, not clock-derived) and `dueDay` from `suspendedUntilDay ?? expiresAt?.day ?? startedAt.day`. Even when records are complete and the claim is healthy the row persists; a lapsed suspension still reads `suspended` and names `reinstate_certification`.
- **Why Low**: hygiene/observability drift; no settlement effect.
- **Fix**: skip the row when `certificationStatus(...) !== 'suspended'` and `certificationRecordsComplete(...)` is true; use `certificationStatusFromState` for status and only emit the row when a real obligation exists.
- **Regression scenarios**:
  - *Positive*: a certified application with complete records produces no requirement row; a suspended one produces a `reinstate_certification` row.
  - *Negative*: after the suspension clock lapses, the row is gone (or reports certified) rather than demanding reinstatement.

### COEF-10 — Sale paths use raw catalog certification definitions while enrollment uses the transitional fallback

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/tools/registry/certification.ts#definitionsFrom` (36) and `src/farmbench/tools/registry/markets.ts` use `certificationsWithTransitional`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (386), `market-channels.ts` (590), `logistics.ts` (450/1997), `markets-specialty.ts` (946) read `context.catalog.certifications.certifications` directly.
- **What happens**: the shipped catalog currently contains `organic_transitional`, so behavior matches today. But if a run catalog omitted it, `apply_certification` would still allow an agent to enroll the fallback definition and pay a fee, while spot/direct/elevator/specialty sales would not see it (`premiumPct` 0 and `recordsComplete` false at sale). Latent parity drift between enrollment and settlement.
- **Why Low**: not reachable with the current shipped catalog.
- **Fix**: introduce one catalog accessor (e.g. `certificationDefinitionsFor(context)`) that applies `certificationsWithTransitional`, and use it in every tool path that reads definitions.
- **Regression scenarios**:
  - *Positive*: with a catalog that omits `organic_transitional`, enrollment and a spot/direct sale both report the same 9% definition and `recordsComplete` state.
  - *Negative*: a custom catalog with its own `organic_transitional` row is used verbatim (no duplicate append).

### COEF-11 — `apply_grant` accepts an unknown program id and returns OK

- **Evidence**: `source-verified`
- **Where**: `src/farmbench/tools/registry/programs.ts#apply_grant` (505), the generic fallback branch after `DISASTER_PROGRAMS` and `COST_SHARE_DEFINITIONS` lookup.
- **What happens**: a program id that is not `crp`, `arc_plc`, a disaster program or a cost-share definition falls through to `nextApplications = [...applications, programId]` and returns `OK` with `{ status: 'submitted' }`. No validation, no eligibility, no payment and no state readout; the agent is told the application succeeded, but nothing in the engine will ever act on it.
- **Why Low**: no money or state corruption; localized validation gap that can mislead an agent about whether a program exists.
- **Fix**: reject unknown program ids with `UNKNOWN_PROGRAM` naming the valid set (or explicitly whitelist the informational `cost_share` markers if those are intended to be accepted without payment).
- **Regression scenarios**:
  - *Positive*: `apply_grant` with `programId: "eqip"` still routes to the cost-share path and passes all its gates.
  - *Negative*: `apply_grant` with `programId: "made_up_program"` returns `UNKNOWN_PROGRAM` and does not append an application marker.

---

## Re-check of previously open note

- The prior note about `organic`'s 3-year transition being unreachable in one season is **confirmed as current catalog reality and now disclosed**, not a defect: the catalog description states the 18% premium is "carryover-only and cannot be earned within one 365-day run", `get_certifications` publishes `premiumCarryoverOnly`/`reachableThisRun`, and `apply_certification` returns `CONFIRM_REQUIRED` unless `confirm:true`. `organic_transitional` (0 years, 9%) is the reachable one-season path. See [stage-2-certification.md](stage-2-certification.md).

---

## Implementation status (2026-12-30)

All findings were re-checked against the current source and the remaining defects were fixed at the root cause. Regression coverage lives in `tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` (21 tests, all passing). Existing tests that encoded the pre-fix contracts were updated to the corrected contracts (`tests/unit/admin-fixes-certification.test.ts`, `tests/unit/engine/wave-i-certifications-programs.test.ts`, `tests/unit/entity-readiness/contractors-certification-auditor.test.ts`).

| Finding | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| COEF-01 | High | Implemented and verified | `src/farmbench/engine/certifications.ts`: `certificationAuditGraceDays`, `certificationAuditWindowOpen`, `certificationAuditDecision` (`deferred`), `auditCertificationsNight`, `resolveCertificationSale`; `src/farmbench/engine/labour-management.ts`: `applyCertificationInspection` | `agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` COEF-01 positive/negative (day-1 claim not audited; past-window draw suspends + 50,000c fine) | The annual audit decision is deferred for `max(1, annual_record_requirement)` days after `startedAt`. The Night, sale and audit-packet paths share the same window so a sale cannot pre-empt it. |
| COEF-02 | High | Implemented and verified | `src/farmbench/engine/certifications.ts`: `certificationRecordKey`, `certificationEvidenceDuplicate`, `recordCertificationPractice` (throws on duplicate), `certificationRecordsComplete` (distinct evidence keys); `src/farmbench/tools/registry/certification.ts`: `log_certification_record` returns `DUPLICATE_RECORD`; `src/farmbench/tools/tool-codes.ts`: registered `DUPLICATE_RECORD`; `src/farmbench/engine/state/invariants-extra.ts`: `assertCertifications` unique dated-record invariant | New COEF-02 positive (two distinct ops → complete) and negative (re-filing → `DUPLICATE_RECORD`, unchanged state), plus invariant test | Re-filing the same `(field/herd, day, yearIndex)` evidence is rejected; one completed work order backs one record. |
| COEF-03 | Medium | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts`: `ecosystemRecordCoversYear`, `ecosystemStackingConflict`, `ecosystemEnrollmentDuplicate` | New COEF-03 positive (3-year record blocks year 1) and negative (1-season record releases year 1) | Guard membership now spans `startedYearIndex..endsYearIndex` instead of the start year only. |
| COEF-04 | Medium | Implemented and verified (already fixed in current tree; re-verified) | `src/farmbench/tools/registry/advanced-systems.ts`: `enroll_ecosystem_market` rejects `!eligibility.ok` with `FIELD_PRACTICE_INELIGIBLE` before charging | New COEF-04 negative (100 ac on 40 ac refused, state unchanged) and positive (eligible enrollment) | None — confirms the source already refuses `acres_exceed_field`/missing practice before the registry fee. |
| COEF-05 | Medium | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts`: `verifyEcosystemCreditsFromState` (invalid evidence is a no-op; substantive practice failures latch the year) | New COEF-05 negative (wrong `field_id` leaves record `enrolled` and retryable, then verifies) | Malformed/mismatched caller evidence no longer persists a rejected status or latches `lastVerificationYearIndex`; only substantive practice rejections latch. |
| COEF-06 | Medium | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts`: `ecosystemProgramCatalogueRows`; `src/farmbench/engine/observe-views.ts`: `ecosystemProgramCatalogue` reuses it; `src/farmbench/engine/observe.ts`: observation type publishes `seasonContractYears`/`seasonEnablingTool`; `src/farmbench/tools/registry/advanced-systems.ts`: `get_ecosystem_markets` publishes `availablePrograms` | New COEF-06 positive (fresh read lists ≥3 programs, both enabling tools resolve via `findTool`) | `get_ecosystem_markets` now includes `availablePrograms` (id, kind, practice, eligible crops, rate, price, fee, contract years, both enabling tools and season term). |
| COEF-07 | Medium | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts`: added `apply_certification`, `log_certification_record`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `apply_eqip_preapproval`, `file_acreage_report`, `close_program_documents` levers with availability + relevance cases | New COEF-07 positive (fresh levers include apply_certification + season enrollment, every tool resolves) and negative (after enrollment the enroll lever disappears and verify appears) | Discovery levers now cover the persona's onboarding loop. |
| COEF-08 | Medium | Implemented and verified | `src/farmbench/engine/certifications.ts`: `CERTIFICATION_VALID_DAYS = 365`, `createCertificationApplication` sets `expiresAt = certifiedAt + 365` | New COEF-08 positive (certified day 100 → expired day 465) and negative (expired claim re-enrolls through `apply_certification`) | A certification now expires one crop year after `certifiedAt`; renewal is via `apply_certification` on the expired application. |
| COEF-09 | Low | Implemented and verified | `src/farmbench/engine/compliance.ts`: `complianceRequirements` accepts certification requirement rows; `src/farmbench/tools/registry/compliance.ts`: `certificationRequirementRows` uses clock-derived status and `certificationRecordsComplete` | New COEF-09 positive (complete claim → no row) and negative (suspended → `reinstate_certification`; incomplete certified → `log_certification_record`) | Healthy certified claims no longer emit a permanent `certification:` obligation; expired claims emit none. |
| COEF-10 | Low | Implemented and verified | `src/farmbench/tools/registry/certification.ts`: exported `certificationDefinitionsFor`; adopted in `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts` (2), `markets-specialty.ts`, `registry-livestock-sales.ts`, `labor.ts`, `quotes.ts` | New COEF-10 positive (catalog without `organic_transitional` still yields 9%) and negative (no duplicate when catalog supplies it) | All sale/verification paths read the transitional-aware definition list. |
| COEF-11 | Low | Implemented and verified (already fixed in current tree; re-verified) | `src/farmbench/tools/registry/programs.ts`: `apply_grant` returns `VALIDATION_ERROR` with `knownPrograms` for unknown ids | New COEF-11 negative (unknown id → `VALIDATION_ERROR`, state unchanged) and positive (`eqip` still routes to cost-share) | None — confirms the source now rejects unknown program ids. |

### Verification commands and results

- `bun test tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` — 21 pass, 0 fail.
- `bun test tests/unit/admin-fixes-certification.test.ts` — 8 pass, 1 pre-existing unrelated failure (`prorationBasis` string drift, not caused by this pass).
- `bun test tests/unit/engine/wave-i-certifications-programs.test.ts` — 10 pass, 2 pre-existing unrelated failures (ARC/PLC stacking and EQIP gate expectations unrelated to COEF).
- `bun test tests/unit/entity-readiness/contractors-certification-auditor.test.ts` — 26 pass, 2 pre-existing unrelated failures (tiny-acre proration and reinstatement deadline day).
- `bun test tests/ecosystem-evidence.test.ts` — 9 pass, 0 fail.
- `bun test tests/unit/engine/ecosystem-settlement-once.test.ts` — 3 pass, 0 fail.
- `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` — 9 pass, 0 fail.
- `bun test tests/unit/engine/p0-observation-exposure.test.ts` — 17 pass, 1 pre-existing unrelated failure (cull candidacy).
- `bunx biome check <touched files>` — no errors in touched files (pre-existing warnings only).


