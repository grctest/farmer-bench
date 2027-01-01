# Verification

Re-derived on 2026-12-28 for `prompts/plan-prompt/certification-06-pollinator-friendly.md`.

## Method

- Read all non-test `lat.md/*.md` design documents (`compliance-trade`, `information-programs`, `marketing-channels`, `events-markets`, `finance-night`, `scoring`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`, `invariants`, `state-model`, `season-workflows`, and the rest of the directory) plus `README.md` and `CHANGELOG.md`. Did not read `plans/` or `deferred/` for current status.
- Traced the live code from `TOOL_REGISTRY` → provider visibility → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night → observation → ledger/scoring → invariants.
- Evidence classes: `source-verified` (current source), `committed-artifact` (committed tests), `historical` (prior reports); **no `runtime-probed` claims**.
- Fixed probe parameters recorded but **not executed**: seed `pollinator-friendly-audit`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days.
- Did not run `bun test`, the check chain, or a live provider.

## Registration and surface anchors checked

| Name | Location | Evidence class | Result |
|---|---|---|---|
| `TOOL_REGISTRY` build + duplicate guard | `src/farmbench/tools/registry.ts` (spreads `certificationToolEntries`; `TOOL_BY_NAME` throws on duplicate) | `source-verified` | Resolved, one registration each |
| `apply_certification` | `src/farmbench/tools/registry/certification.ts` order 75, phase `M/A/E` | `source-verified` | Present |
| `log_certification_record` | same file, order 76, phase `M/A/E` | `source-verified` | Present |
| `get_certifications` | same file, order 77, phase `*`, `readOnly` | `source-verified` | Present |
| `reinstate_certification` | `src/farmbench/tools/registry/compliance.ts:1053`, phase `M/A/E` | `source-verified` | Present |
| Provider visibility / availability | `providerVisibleTools`, `availableToolsForState` (phase + `available` + prerequisite); certification tools have no extra `available` predicate | `source-verified` | OK |
| Argument validation and aliases | `validateToolArgs`, `normalizeToolArgKeys`; `certification_id` → `certificationId` alias | `source-verified` | OK |
| Dispatcher idempotency | `src/farmbench/runner/dispatcher.ts` (call-id/content key; `invokeTool`) | `source-verified` | OK |
| `assertStateInvariants` call sites | `dispatcher.ts:1660`, `tick.ts:122`, `facade.ts`, `snapshot-storage.ts:378` | `source-verified` | OK |

## Certifications module anchors

| Symbol | Location | Verified use |
|---|---|---|
| `ORGANIC_TRANSITIONAL_DEFINITION` | `src/farmbench/engine/certifications.ts:25` | Reachable one-season profile; `catalog organic` multi-year is distinct |
| `certificationStatus` | `:79` | Clock-derived; `pollinator_friendly` certifies on application day |
| `certificationsWithTransitional` | `:175` | Appends the transitional definition used by tools |
| `certificationUnreachableThisRun` | `:187` | `pollinator_friendly` → false |
| `certificationCoversCrop` | `:234` | 7 catalog crops; excludes corn |
| `certificationPremiumPct` | `:275` | `requireRecords` gate and cap documented |
| `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` | `:337` | 200 units/acre/year cap |
| `certificationExpectedRecords` | `:361` | Per-year expected count |
| `certificationRecordHasEvidence` | `:379` | Field/herd + kind + day + yearIndex required |
| `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | `:395` | 15 m |
| `certificationLowDriftTicketRecorded` | `:397` | Completed spray ticket with 15 m buffer, stop rule, read-back |
| `certificationHabitatWorkRecorded` | `:423` | Ecosystem record or `operationsLog` habitat entry |
| `certificationPracticeReady` | `:465` | Pollinator branch calls the two predicates above |
| `certificationEvidenceCorroborated` | `:557` | **Requires `order.dueDay`/`dueYearIndex` (PF-01)** |
| `certificationRecordsComplete` | `:614` | Reads persisted `records[]` |
| `certificationAuditFires` | `:654` | Seeded annual draw, 15% |
| `certificationAuditDecision` | `:697` | Once-per-year marker, no re-roll |
| `auditCertificationsNight` | `:839` | Live Night caller |
| `createCertificationApplication` | `:946` | Fee rounding, status, certifiedAt |
| `recordCertificationPractice` | `:985` | Live record mutation |
| `suspendCertification` | `:1023` | Live suspension, 365 days |
| `reinstateCertification` | `:1068` | **Drops `records` (PF-02)** |
| `resolveCertificationSale` | `:1133` | Single premium authority |

## Catalog and Night wiring

| Anchor | Location | Status |
|---|---|---|
| `pollinator_friendly` catalog row | `src/farmbench/catalog/data/certifications/certifications.json` | `transition_years: 0`, `audit_probability_pct: 15`, `premium_pct: 6`, `fee_cents_per_acre: 1000`, `annual_record_requirement: 1`, 7 `crop_ids` |
| `buildObservation` spreads `salesView` | `src/farmbench/engine/observe.ts:6014` | credentials reachable as `observation.sales.credentials` |
| `buildSalesObservationSlices` | `src/farmbench/engine/observe-views.ts:1574`; `credentials` at `:2529`; `certificationRecordsComplete` at `:2420` | Live |
| `regulatorStandingView` | `src/farmbench/engine/reputation.ts`; used in `observe-views.ts` | Live |
| `auditCertificationsNight` Night caller | `src/farmbench/engine/finance/lending-night.ts:181` (called from `settlementSweepsNight` via `finance-system.ts:181`) | Live |
| Catalog definitions into finance context | `src/farmbench/engine/systems.ts:122` | Live |
| `postFsaArcPlc` | `src/farmbench/engine/programs.ts:1515`; caller `lending-night.ts:176` | Live |
| `fsaEligibility` / `fsaEligibilityForState` | `programs.ts:350` / `:1051`; read caller `tools/registry/programs.ts:1247` | Live |
| `arcPaymentCents` | `programs.ts:423`; used in `postFsaArcPlc` | Live |
| `crpEnrollmentEffects` | `programs.ts:755` | Advisory helper (leases) |
| `allocateExtendedPrograms` | `programs.ts:673` | No live caller in tool/dispatcher tree (program prompt scope) |

## Post-remediation claims checked against current source

| Claim | Verified? | Evidence |
|---|---|---|
| CER-01 resolved: `salesView` derives `recordsComplete` and enabling tool from `certificationRecordsComplete` | Yes | `observe-views.ts:2420–2458` |
| CER-05 resolved: evidence-free record call rejected | Yes | `registry/certification.ts` invoke (evidence shape + corroboration checks) |
| CER-04/CER-06 resolved: transitional definition is real/reachable; Night audit + suspension live | Yes | `certifications.ts:25`, `:839`; `lending-night.ts:181` |
| PF-N1 resolved: practice gate requires low-drift ticket or habitat work | Yes | `certifications.ts:514–545` |
| PF-N4 resolved: enrolment payload includes the record obligation | Yes (current source includes `annualRecordRequirement` and `expectedRecords` in the `apply_certification` result at `registry/certification.ts:234–237`) | `source-verified` |
| No runtime probe | Confirmed | Probe parameters recorded at top; not executed |

## Committed-artifact notes

- `tests/unit/admin-fixes-certification.test.ts:152-176` asserts `certificationEvidenceCorroborated` is true for `fieldHistory`; current source only accepts a completed work order → stale (PF-08).
- `tests/unit/engine/labour-verification-apiary.test.ts:838-870` logs a certification record with only `applicationId`; current source rejects that → stale (PF-08).
- `tests/unit/w2-compliance.test.ts` asserts the withheld-premium path; consistent with current `resolveCertificationSale`, except that the record it builds is a fabricated application, not a tool-enrolled one.

## What is not proven

- No dispatcher run was executed, so the exact `validateToolArgs` acceptance, ordering, and end-to-end state after a 365-day fixed-seed run are not runtime-probed. The PF-01 failure is derived from static dataflow (no code path assigns `dueDay`/`dueYearIndex` to a tool-created crop work order), which is sufficient to establish the impossibility for the field-evidence branch.
- No economic result is claimed from a live run; the arithmetic in [stage-08-profit-invariants.md](stage-08-profit-invariants.md) is source-derived.

## Post-implementation verification (2026-12-31)

All nine findings were re-checked and implemented; every claim below is exercised
by targeted regression tests.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/certifications-pollinator.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/admin-fixes-certification.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/labour-verification-apiary.test.ts` | 19 pass, 8 fail (8 unrelated pre-existing failures; both certification tests pass) |
| `bun test tests/unit/entity-readiness/certifications-organic.test.ts tests/unit/entity-readiness/certifications-grass-fed.test.ts tests/unit/entity-readiness/local-csa-certification.test.ts` | 53 pass, 0 fail |
| `bun test tests/unit/final-finance-certification-programs.test.ts tests/unit/sales-readiness-certification-premium.test.ts` | 12 pass, 0 fail |
| `bunx biome check src/farmbench/engine/certifications.ts src/farmbench/engine/state/invariants-extra.ts src/farmbench/tools/registry/certification.ts src/farmbench/catalog/data/certifications/certifications.json tests/unit/entity-readiness/certifications-pollinator.test.ts` | no errors (pre-existing warnings only) |
| `lat check` | new `certifications-pollinator` test section resolves; 265 pre-existing repo-wide errors remain unrelated to this report |

Regression coverage added in `tests/unit/entity-readiness/certifications-pollinator.test.ts`:

- PF-01: a completed work order with `dueDay: null` corroborates a field record
  (OK, `recordsComplete: true`, sale pays 6%); no completed work order is
  rejected with `VALIDATION_ERROR` and leaves state unchanged.
- PF-02: records survive suspension + reinstatement; `assertCertifications`
  rejects `recordCount`/`records.length` disagreement.
- PF-03: `file_log_entry` habitat self-attestation no longer satisfies the
  practice gate; a verified `ecosystemMarkets` habitat record does.
- PF-04: suspended claim advertises `reinstate_certification` on both
  `get_certifications` and observation; certified-incomplete claim advertises
  `log_certification_record`.
- PF-05: `noticeEnablingTool('CERTIFICATION_PREMIUM_WITHHELD')` is
  `log_certification_record`.
- PF-06: catalog description states the practice-gated flat 6% premium.
- PF-07: `apply_certification.description` contains every catalog id; unknown
  id still returns `UNKNOWN_CERTIFICATION`.
- PF-09: day-10 365-day suspension publishes year 1 day 10; same-year suspension
  keeps its stored year/day.

Artifact note: `docs/reference/tools/certification.json` retains the pre-fix
`apply_certification` description and was not regenerated (`bun run api:manifest`
is not run in this task).
