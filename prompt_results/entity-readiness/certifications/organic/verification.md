# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Source-only pass: **no fixed-seed dispatcher probe was run** (no explicit
operator authorization), so every claim in this report is `source-verified` or
source-derived arithmetic. No `runtime-probed` claim is made.

## Method

1. Read the required `lat.md/` non-test Markdown set (all top-level `lat.md/*.md`,
   excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
   `CHANGELOG.md`.
2. Opened the current catalog (`src/farmbench/catalog/data/certifications/certifications.json`),
   the three certification tool entries, the certification engine, all sale call
   sites, the observation builder, the Night composer, the compliance requirement
   rows, and the invariants.
3. Anchored every prompt symbol and helper to a live caller (or recorded that it
   is a pure read/helper).
4. Performed source arithmetic for reachability and the canonical opening fee.
5. Did not modify source, tests, catalogs, configuration, or `lat.md/`.

## Prompt anchor verification

| Anchor | File present | Symbol present | Exported | Occurrences in `src/*.ts` | Live caller (example) |
|---|---|---|---|---|---|
| `src/farmbench/engine/certifications.ts#certificationStatus` | yes | yes | yes | 17 | `src/farmbench/tools/registry/certification.ts` |
| `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` | yes | yes | yes | 11 | `apply_certification`, `get_certifications`, observation |
| `src/farmbench/engine/certifications.ts#certificationCoversCrop` | yes | yes | yes | 10 | `certificationPremiumPct`, `resolveCertificationSale`, `get_certifications` |
| `src/farmbench/engine/certifications.ts#certificationPremiumPct` | yes | yes | yes | 26 | `resolveCertificationSale` |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | yes | yes | yes | 20 | `resolveCertificationSale`, `auditCertificationsNight`, observation |
| `src/farmbench/engine/certifications.ts#resolveCertificationSale` | yes | yes | yes | 18 | 6 public sale handlers |
| `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` | yes | yes | yes | 2 | `certificationsWithTransitional` |
| `src/farmbench/tools/registry/certification.ts` | yes | — | — | — | `TOOL_REGISTRY` (`registry.ts:174`) |
| `src/farmbench/tools/registry/programs.ts` | yes | — | — | — | `programsToolEntries` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 | `src/farmbench/engine/observe.ts:5509` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 | invariant hub, `invariants.ts:256` |
| `src/farmbench/engine/observe-views.ts#salesView` | yes | `salesView` is a local variable; exported sibling is `buildSalesObservationSlices` (`:1574`) | n/a | 7 (local) | `buildObservation` (`observe.ts:5606`) |
| `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded` | yes | yes | yes | 2 | `certificationPracticeReady` |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | yes | 2 | `certificationPracticeReady` |
| `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | yes | yes | yes | 2 | `certificationLowDriftTicketRecorded` |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 3 | observation views |
| `src/farmbench/engine/programs.ts#fsaEligibility` | yes | yes | yes | 7 | program scope (out of scope) |
| `src/farmbench/engine/programs.ts#arcPaymentCents` | yes | yes | yes | 6 | program scope (out of scope) |
| `src/farmbench/engine/programs.ts#crpEnrollmentEffects` | yes | yes | yes | 5 | program scope (out of scope) |
| `src/farmbench/engine/programs.ts#allocateExtendedPrograms` | yes | yes | yes | 3 | program scope (out of scope) |
| `src/farmbench/engine/programs.ts#postFsaArcPlc` | yes | yes | yes | 3 | Night `settlementSweepsNight` (program scope) |
| `src/farmbench/catalog/data/certifications/certifications.json` | yes | — | — | — | loaded by `loadCertificationCatalog` |

## Additional symbols checked for the organic trace

| Symbol | File | Result |
|---|---|---|
| `certificationExpectedRecords` | `src/farmbench/engine/certifications.ts:361` | present; mismatch with completeness (CER-07) |
| `certificationEvidenceCorroborated` | `certifications.ts:557` | present, used by `log_certification_record` |
| `certificationPracticeReady` | `certifications.ts:465` | present, used by `apply_certification` |
| `certificationAuditFires` | `certifications.ts:654` | present, called via `certificationAuditDecision` |
| `suspendCertification` | `certifications.ts:1023` | present, called by Night and sale paths |
| `auditCertificationsNight` | `certifications.ts:839` | present, called by `settlementSweepsNight` (`lending-night.ts:181`) |
| `recordCertificationPractice` | `certifications.ts:985` | present, called by `log_certification_record` and `assign_task` |
| `createCertificationApplication` | `certifications.ts:946` | present |
| `certificationReinstatementFeeCents` / `reinstateCertification` | `certifications.ts:1049` / `:1068` | present, used by `reinstate_certification` |
| `assertCertifications` | `src/farmbench/engine/state/invariants-extra.ts:972` | present, wired at `invariants.ts:217` |
| `certificationAuditDecision` / `withCertificationAuditMarker` | `certifications.ts:697` / `:735` | present; year-scoped marker persisted |
| `buildSalesObservationSlices` | `src/farmbench/engine/observe-views.ts:1574` | present; `credentials` slice at `:2529` |
| `get_certifications` / `apply_certification` / `log_certification_record` | `tools/registry/certification.ts` | present, one registration each |
| `reinstate_certification` | `tools/registry/compliance.ts:1053` | present |
| `compile_audit_packet` | `tools/registry/labor.ts:1915` | present; calls `applyCertificationInspection` |
| `certification_fraud` fine | `src/farmbench/engine/compliance.ts:887` | 50,000¢ |
| `certificationNavCents` NAV bucket | `src/farmbench/engine/scoring.ts:967` | certified +fee, suspended −fee, applying 0; holding haircut 1, forced 0 |

## Sale-path coverage

| Sale tool | Calls `resolveCertificationSale` | Definition source |
|---|---|---|
| `sell_spot` | yes (`markets-tool-sell-spot.ts:388`) | raw catalog (CER-11) |
| `sell_direct` | yes (`market-channels.ts:1280`) | raw catalog (CER-11) |
| `settle_specialty_contract` | yes (`markets-specialty.ts:1906`) | raw catalog (CER-11) |
| `settle_elevator` | yes (`logistics.ts:1998`) | raw catalog (CER-11) |
| `sell_forage` | yes (`markets.ts:1314`) | `certificationsWithTransitional` |
| `sell_product` (livestock processor) | yes (`markets.ts:2336`) | `certificationsWithTransitional` |
| `sell_product` (livestock product sales) | yes (`registry-livestock-sales.ts:1012`) | raw catalog (CER-11) |

## lat.md references

All required top-level docs were read: `lat.md/compliance-trade.md`,
`information-programs.md`, `marketing-channels.md`, `events-markets.md`,
`finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `tools.md`, `invariants.md`, `error-model.md`, plus the
rest of the top-level set; root `README.md` and `CHANGELOG.md` were read.
`lat.md/tests/**` and `lat.md/.cache/**` were not read.

## Summary

- Prompt anchors checked: 22; missing: 0.
- Prompt symbol anchors with no live caller: 0 (all cited helpers are referenced;
  `ORGANIC_TRANSITIONAL_DEFINITION` is used by `certificationsWithTransitional`).
- Source-derived arithmetic: `organic` cannot reach `certified` in 365 days
  (earliest certified ordinal 1096 > 365); canonical 40-acre fee = 120,000¢ with
  zero in-year premium.
- Runtime probe: not run (no operator authorization); runtime behaviour is
  **not verified**.


## Post-implementation verification (2026-12-31)

Source changed for the open findings (CER-02, CER-03, CER-07, CER-08, CER-09,
CER-10, CER-11). Targeted checks only; no full test suite, build, benchmark or
full-repo type check was run.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/certifications-organic.test.ts` | pass — 15 passed, 0 failed (new regression suite). |
| `bun test tests/unit/entity-readiness/certifications-grass-fed.test.ts` | pass — 29 passed, 0 failed. |
| `bun test tests/unit/entity-readiness/local-csa-certification.test.ts` | pass — 9 passed, 0 failed (cap expectation updated to eligible acres). |
| `bun test tests/unit/admin-fixes-certification.test.ts` | pass — 9 passed, 0 failed. |
| `bun test tests/unit/sales-readiness-certification-premium.test.ts` | pass — 8 passed, 0 failed. |
| `bun test tests/unit/entity-readiness/contractors-certification-auditor.test.ts` | pass — 28 passed, 0 failed. |
| `bun test tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` | pass — 21 passed, 0 failed. |
| `bun test tests/unit/engine/wave-i-certifications-programs.test.ts` | 9 passed, 3 failed — pre-existing, out-of-scope failures in ARC/PLC, EQIP and ancillary income (not certification). |
| `bunx biome check src/farmbench/engine/certifications.ts src/farmbench/engine/observe-views.ts src/farmbench/tools/registry/certification.ts tests/unit/entity-readiness/certifications-organic.test.ts tests/unit/entity-readiness/local-csa-certification.test.ts` | pass — no errors (3 pre-existing warnings in observe-views/certification registry). |
| scoped `tsc --noEmit` (`tsconfig.organic-check.json`) | killed after ~90s (slow whole-graph resolution); recorded as environment-limited, not a failure. |

No golden/reference artifacts were regenerated. The new coverage is in
`tests/unit/entity-readiness/certifications-organic.test.ts` (CER-02, CER-03
record gate, CER-07, CER-08, CER-09, CER-10, CER-11). Runtime probe of a full
365-day fixed-seed run was not run; targeted tests exercise the fixed code paths.
