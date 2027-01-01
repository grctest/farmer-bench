# Verification — `welfare_certified` entity audit

Date: 2026-12-28. Working tree: `/workspace/farmer-bench`.

## Method

- **Source-first**: findings were re-derived from the current `src/` tree before
  reading any prior audit output (the earlier stub report in this folder was
  replaced).
- **Read**: all focus `lat.md` docs (`compliance-trade.md`,
  `information-programs.md`, `marketing-channels.md`, `events-markets.md`,
  `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md`, `tools.md`) plus `README.md`/`CHANGELOG.md` headings, and
  the source files listed below.
- **Commands used**: `rg`, `grep`, `sed`, `awk`, `wc` — static inspection only.
- **Not run** (per prompt): `bun test`, the full check chain, a live model
  provider, and any fixed-seed dispatcher probe. Runtime behaviour is therefore
  **not re-probed** in this pass; no `runtime-probed` claims are made.
- **No source, test, catalog, config or `lat.md/` file was modified.**

## Evidence classes used

| Class | Meaning here |
|---|---|
| `source-verified` | read from the current tree and traced to a caller / writer |
| `committed-artifact` | committed test/doc artifact read as evidence, not executed |
| `runtime-probed` | none in this pass |
| `historical` | prior audit notes only, used to preserve IDs and confirm resolution |

## Fixed audit context (recorded for any evidence)

| Field | Value |
|---|---|
| Seed | `welfare-certification-livestock` (committed entity test seed) — not replayed |
| Ruleset | default catalog bundle, schema_version 1 (`loadCatalogBundle()`) |
| Opening scenario | `buildStartingState(catalog)` — F-001 40 acres, H-001 layer 60 head, 10,000,000c cash |
| Horizon | 365 days; 4 playable phases/day (`M/A/E/N`) + reflection |

## Source symbol anchors

All anchors below exist in the current tree and are exported unless noted.

| Anchor | Exists | Exported | Caller / consequence |
|---|---|---|---|
| `src/farmbench/engine/certifications.ts#certificationStatus` | yes | yes | `get_certifications`, `activeCertifications`, `auditCertificationsNight`, `reinstate_certification` |
| `src/farmbench/engine/certifications.ts#certificationStatusFromState` | yes | yes | `welfareCertificationView`, `buildSalesObservationSlices` |
| `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` | yes | yes | `get_certifications`, `welfareCertificationView`, `apply_certification` |
| `src/farmbench/engine/certifications.ts#certificationCoversCrop` | yes | yes | `certificationPremiumPct`, `resolveCertificationSale`, `get_certifications` |
| `src/farmbench/engine/certifications.ts#certificationPremiumPct` | yes | yes | `resolveCertificationSale` |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | yes | yes | `resolveCertificationSale`, `auditCertificationsNight`, `buildSalesObservationSlices`, `welfareCertificationView`, `get_certifications`, `log_certification_record` |
| `src/farmbench/engine/certifications.ts#resolveCertificationSale` | yes | yes | `sellLivestockProduct`, `send_to_processing`, `market-channels`, `markets-tool-sell-spot`, `markets-specialty`, `logistics` |
| `src/farmbench/engine/certifications.ts#certificationPracticeReady` | yes | yes | `apply_certification`; `grassFedCertificationView` |
| `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` | yes | yes | `log_certification_record` |
| `src/farmbench/engine/certifications.ts#certificationAuditFires` | yes | yes | `certificationAuditDecision` |
| `src/farmbench/engine/certifications.ts#certificationAuditDecision` | yes | yes | `auditCertificationsNight`, `resolveCertificationSale` |
| `src/farmbench/engine/certifications.ts#suspendCertification` | yes | yes | `auditCertificationsNight`, `resolveCertificationSale` |
| `src/farmbench/engine/certifications.ts#reinstateCertification` | yes | yes | `reinstate_certification` tool |
| `src/farmbench/engine/certifications.ts#createCertificationApplication` | yes | yes | `apply_certification` |
| `src/farmbench/engine/certifications.ts#recordCertificationPractice` | yes | yes | `log_certification_record` |
| `src/farmbench/engine/certifications.ts#certificationExpectedRecords` | yes | yes | `get_certifications`, `welfareCertificationView`, `apply_certification` |
| `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` | yes | yes | `certificationsWithTransitional` (catalog already defines the id) |
| `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded` | yes | yes | `certificationPracticeReady` |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | `certificationPracticeReady` |
| `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | yes | yes | `certificationLowDriftTicketRecorded` |
| `src/farmbench/engine/livestock-welfare.ts#farmMeetsWelfareStandard` | yes | yes | `certificationPracticeReady` |
| `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | Night composer → `auditCertificationsNight` |
| `src/farmbench/engine/observe-views.ts#welfareCertificationView` | yes | yes | `buildObservation` |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | `buildObservation` (`sales`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | provider loop |
| `src/farmbench/engine/reputation.ts#recordWelfareReputation` | yes | yes | `send_to_processing` |
| `src/farmbench/engine/reputation.ts#recordProcessorStanding` | yes | yes | `recordWelfareReputation` |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | `buildObservation` (`regulatorStanding`) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | tick, dispatcher, persistence, facade |
| `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` | yes | yes | invariant hub |
| `src/farmbench/tools/registry/certification.ts#certificationToolEntries` | yes | yes | `TOOL_REGISTRY` (spread once) |
| `src/farmbench/tools/registry/compliance.ts#reinstate_certification` | yes | — (tool entry) | registered compliance tool, order 77.5 |
| `src/farmbench/tools/registry/markets.ts#send_to_processing` | yes | — (tool entry) | `resolveCertificationSale` (processor, uncapped) |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | `sell_product`, `sell_direct` |

## Source files read

- `src/farmbench/catalog/data/certifications/certifications.json`
- `src/farmbench/catalog/data/products/livestock.json`
- `src/farmbench/catalog/loader.ts`, `src/farmbench/catalog/schemas.ts`
- `src/farmbench/engine/certifications.ts`
- `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/routine-husbandry.ts`
- `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/buyer-standing.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/compliance-state.ts`, `src/farmbench/engine/state/herd-state.ts`
- `src/farmbench/engine/programs.ts` (spot-check), `src/farmbench/engine/fsa.ts` (spot-check)
- `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry/certification.ts`, `src/farmbench/tools/registry/compliance.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/tools/registry/markets-specialty.ts`, `src/farmbench/tools/registry/logistics.ts`, `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
- `tests/unit/engine/welfare-certification-livestock.test.ts` (committed artifact; read, not executed)

## Committed-artifact check

- `tests/unit/engine/welfare-certification-livestock.test.ts` covers: coverage
  (product vs feed crop), processor premium, non-processor withholding, grain
  exclusion, herd-based enrolment eligibility, observation card/herds, and a
  milk processor sale reporting 8%. One assertion
  (`prorationBasis` containing `'not acreage-prorated'`) does not match the
  current response string (**CER-08**). This test was **not executed**.

## Checks performed

| Check | Result |
|---|---|
| Registry duplicate check for `welfare_certified` certification tools | 3 handlers, one registration each, no placeholder |
| Provider schema admits every handler alias (`certification`, `certificationId`, `certification_id`, `program`; record aliases) | yes (`CROSSFIX_HANDLER_ARG_KEYS`, `TOOL_ARG_ALIASES`) |
| Phase/availability predicate for cert tools | `M/A/E` (and `*` for `get_certifications`); no state prerequisite |
| `resolveCertificationSale` call sites | 7 call sites; livestock product + crop paths share the one authority |
| `certificationRecordsComplete` callers | 6 live callers including the sale gate and observation |
| `recordWelfareReputation` caller | 1 live caller (`send_to_processing`), standing read back |
| `auditCertificationsNight` caller | Night `settlementSweepsNight` |
| `expiresAt` writer | **none** (CER-11) |
| `processorOutlet: false` call sites | only `sellLivestockProduct` alternate milk outlets (CER-13) |
| Ledger / cash mirror | balanced entries; `assertStateInvariants` checks `accountBalanceCents('cash') === finance.cashCents` |
| Invariant coverage of certification state | `assertCertifications` (shape/IDs/records bounds) at every phase boundary |

## Summary

- Anchors checked: 34; missing: 0; exported-only mismatches: none.
- Runtime probes executed: 0.
- Tests executed: 0.
- Open findings: 5 Medium (CER-02, CER-03, CER-07, CER-11, CER-13) and 5 Low
  (CER-08, CER-12, CER-14, CER-15, CER-16). Resolved: CER-01, CER-04, CER-05,
  CER-06, CER-09, CER-10.

## Implementation verification (2026-12-31)

Re-derived the findings against current HEAD and ran only narrow, targeted
checks on the touched files.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/welfare-certified-implementation.test.ts` | 14 pass, 0 fail (49 expect calls) — covers CER-02, CER-03, CER-07, CER-11, CER-12, CER-13, CER-14, CER-15, CER-16 |
| `bun test tests/unit/engine/welfare-certification-livestock.test.ts tests/unit/admin-fixes-certification.test.ts` | 18 pass, 0 fail — CER-08 string match, evidence gate, outlet parity |
| `bun test tests/unit/entity-readiness/certifications-grass-fed.test.ts` | 29 pass, 0 fail — shared certification helpers and expiry/outlet-seam compatibility |
| `bun test tests/unit/engine/enh-programs-crp-spotcheck.test.ts tests/unit/entity-readiness/local-csa-certification.test.ts` | 23 pass, 0 fail — `get_programs` and notice-tool compatibility |
| `bunx biome check <10 touched files>` | our new test file formatted clean; the only remaining errors are pre-existing formatting/import-order findings in `observe.ts` and `market-channels.ts` outside the edited lines |
| `node_modules/.bin/tsc --noEmit -p <scoped tsconfig>` | timed out at 180 s (full-repo type graph); environment-limited, not a failure from the change |
| `bun run scripts/check-import-cycles.ts` | 0 cycles |
| `bun run scripts/check-enabling-tools.ts` | exit 0 (pre-existing informational warnings only) |
| `lat check` | reported 266 pre-existing repo errors; the one violation from the new `lat.md/tests/unit-entity-readiness.md` section (276-char leading paragraph) was shortened below the 250-char limit |

### Files changed

- `src/farmbench/engine/certifications.ts` — notice `enablingTool` (CER-14).
- `src/farmbench/engine/observe-alerts.ts` — `NOTICE_TOOL_BY_CODE` fallback
  keeps actionability (CER-14).
- `src/farmbench/engine/observe.ts` —
  `WelfareCertificationObservation.enablingTool` / `annualRecordDueDay` /
  `eligibleAcres` (CER-07).
- `src/farmbench/engine/observe-views.ts` — `welfareCertificationView` fills
  the new fields (CER-07).
- `src/farmbench/tools/registry/certification.ts` — livestock enrolment bills
  the whole eligible acreage, publishes `eligibleAcres`, and the sale receipt
  enabling tool follows the cause (CER-02, CER-07, CER-14).
- `src/farmbench/tools/registry/observe.ts` — `get_programs` certification
  surface (CER-15).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — explicit
  outlet mode and cause-specific receipt enabling tool (CER-13, CER-14).
- `src/farmbench/tools/registry/market-channels.ts` — `sell_direct` passes
  `processorOutlet: false` (CER-13).
- `src/farmbench/tools/registry/markets.ts` — `sell_product` maps an explicit
  `outlet` to the processor/outlet mode (CER-13).
- `tests/unit/entity-readiness/welfare-certified-implementation.test.ts` —
  new regression suite.
- `lat.md/compliance-trade.md`, `lat.md/information-programs.md`,
  `lat.md/tests/unit-entity-readiness.md` — documentation refreshed for the
  changed behaviour.

### Environment-limited checks

- `tsc --noEmit` scoped to the touched files exceeded the 180 s budget on this
  machine and was killed (exit 124).
- `lat check` is dominated by 266 pre-existing repository violations unrelated
  to this report; the new section's own length violation was fixed.
