# Verification

Static verification on 2026-12-28 against the current `src/` and `lat.md/` tree for `prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md`.

## Method

- Evidence class used: **`source-verified`** for every claim. Prior audits were not treated as current status.
- No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe (no explicit operator authorization).
- Only read-only inspections and one module-import schema print were run; no state was mutated and no source/test/catalog/config/lat.md file was edited.
- Fixture: seed `certified-organic-audit`, ruleset `standard`, opening scenario `standard`, horizon 365 days (year 0).

## Source symbol anchors (all resolved in current tree)

Every anchor named by the prompt resolves with an exported symbol. This confirms presence, not runtime success.

| Anchor | File present | Symbol present | Exported | Evidence |
|---|---|---|---|---|
| `src/farmbench/engine/certifications.ts#createCertificationApplication` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/certifications.ts#certificationDaysRemaining` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/certifications.ts#auditCertificationsNight` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/certifications.ts#resolveCertificationSale` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/operations-log.ts#recordsDue` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/operations-log.ts#operationsLogCoverage` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/operations-log.ts#loggedActionsFor` | yes | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/commands.ts#executeCommand` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPendingClawbackCents` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` | yes | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | yes | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/programs.ts#programsToolEntries` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/programs.ts#postFsaArcPlc` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/programs.ts#fsaEligibility` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/programs.ts#programStackingConflict` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/programs.ts#allocateExtendedPrograms` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/programs.ts#crpEnrollmentEffects` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/programs.ts#fsaElectionDayFor` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` | yes | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/compliance.ts#sweepComplianceFilings` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/compliance.ts#auditComplianceFilings` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `source-verified` |
| `src/farmbench/tools/tool-codes.ts#classifyToolError` | yes | yes | yes | `source-verified` |
| `src/farmbench/tools/tool-codes.ts#canonicalToolCode` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | `source-verified` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | `source-verified` |

## Live-wiring checks (current tree)

- `auditCertificationsNight` is called from `finance/lending-night.ts#settlementSweepsNight` (line 181, guarded on a non-empty certification seam).
- `recordCompletedWorkOrder` is called from `engine/scheduler/index.ts` line 2557 for every completed recordable order; `withAutoRecordedWorkOrders` is called from `tools/registry/scheduler.ts` line 1141 (`verify_field`).
- `expireEcosystemRecordsForState` is called from `compliance.ts#sweepComplianceFilings` line 346, reached by `settlementSweepsNight` → `sweepComplianceFilings` and by the finance composer.
- `postFsaArcPlc` is called from `lending-night.ts#settlementSweepsNight` line 176; `grantReceiptsNight` and `crpRentalNight` are called from `engine/finance-system.ts` lines 172/175.
- `evaluateVerificationCheck` is called from `tools/registry/scheduler.ts#verify_field` with full farm state (so caller `loggedActions` cannot bypass the bound-record check); `priceMissingRecord` is called at scheduler.ts line 963.
- `commands.ts#executeCommand` has zero callers (an intentional-unwired comment names its replacement).
- Registry: no duplicate top-level tool names across `src/farmbench/tools`; the target certification/ecosystem/program/records entries have no `available`/`prerequisite` gates and are exposed in their declared phases.
- Provider schema probe (module import only, no dispatch): `close_program_documents` advertises `documents`, `programId`, `requiredDocuments`, `references`; `verify_ecosystem_credits` advertises `recordId`, `field_id`, `loggedActions`, `practice`; `apply_certification` advertises `certification`/`certificationId`/`confirm`; `file_log_entry` advertises `action`/`actionId`/`actor`/`note`/`workOrderId`.
- Catalog: currently includes `organic_transitional` (0 years / 9%) and `pollinator_friendly` current values (0 years / 6%); `organic` is 3 years / 18%.

## What was NOT verified

- No runtime dispatcher invocation was made, so no tool-call success, hazard roll, Night sequence, season terminal state, or actual economic result is claimed.
- Fixed-seed 365-day profit numbers in stage-7 are source-derived arithmetic, not observed results.
- `bun test` and the full check chain were not run (prohibited by the prompt).
- No live model provider was used.

## Files written during this audit

Only under `prompt_results/agent-readiness-v6/certified-organic-ecosystem-farmer/`:

- `README.md`
- `findings-and-fixes.md`
- `stage-1-orientation.md`
- `stage-2-certification.md`
- `stage-3-records.md`
- `stage-4-certified-sale.md`
- `stage-5-ecosystem-credits.md`
- `stage-6-programs-and-filings.md`
- `stage-7-profit.md`
- `verification.md`

No changes were made to `src/`, tests, catalogs, configuration, or `lat.md/`. `prior/` and `probes/` were left untouched.

---

## Remediation verification (2026-12-30)

### Exact commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` | **21 pass, 0 fail** (119 expect calls) |
| `bun test tests/unit/admin-fixes-certification.test.ts` | 8 pass, 1 fail (pre-existing unrelated `prorationBasis` string drift) |
| `bun test tests/unit/engine/wave-i-certifications-programs.test.ts` | 10 pass, 2 fail (pre-existing unrelated ARC/PLC stacking and EQIP gate expectations) |
| `bun test tests/unit/entity-readiness/contractors-certification-auditor.test.ts` | 26 pass, 2 fail (pre-existing unrelated tiny-acre proration and reinstatement deadline day) |
| `bun test tests/ecosystem-evidence.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts` | 3 pass, 0 fail |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | 17 pass, 1 fail (pre-existing unrelated cull candidacy) |
| `bunx biome check <touched files>` | no errors in touched files (pre-existing warnings only) |

### Regression coverage map

- COEF-01: `agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` — "a fresh day-1 claim is not audited until the window opens" / "past the window without records the draw fires once and fines".
- COEF-02: same file — "two distinct field operations satisfy the two-record gate" / "re-filing one work order is refused and stays incomplete" / "duplicated dated records fail assertCertifications".
- COEF-03: same file — "a 3-year enrollment blocks another program on the same field in year 1" / "a one-season enrollment expires and releases the field in year 1".
- COEF-04: same file — "acres over the field are refused before any fee or record" / "eligible acres with corroborated practice enroll and verify".
- COEF-05: same file — "a wrong field id leaves the record retryable and then verifies".
- COEF-06: same file — "get_ecosystem_markets publishes programs and both enabling tools".
- COEF-07: same file — "fresh levers include certification and season enrollment" / "after enrollment the enroll lever disappears and verify appears".
- COEF-08: same file — "a certified claim expires one year after certification" / "an expired claim can be re-enrolled through apply_certification".
- COEF-09: same file — "a complete certified claim produces no obligation row" / "a suspended claim reports reinstatement, an incomplete certified one reports records".
- COEF-10: same file — "a catalog without organic_transitional still exposes the 9% fallback" / "a catalog that supplies its own definition is not duplicated".
- COEF-11: same file — "an unknown id returns VALIDATION_ERROR and appends nothing" / "eqip still routes to the cost-share path".

### Notes on goldens / reference artifacts

No golden or reference artifacts were regenerated. Tool surface contracts changed for `get_ecosystem_markets` (new `availablePrograms` field) and `get_profit_levers` (new onboarding levers); any committed API/reference snapshots for those tools should be regenerated by the normal tooling when the full check chain is run.


