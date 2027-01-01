# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe, no `bun test`, no live model provider, and no source/test/catalog/config/`lat.md` change.

## Method

1. Read the required design set only: `lat.md/{information-programs,events-markets,weather,runner-scripts,enterprise-economics,finance,finance-night,scoring,compliance-trade,environmental-systems,error-model,tool-catalog,tools,tool-plumbing,lat,provenance-integrity}.md`, `README.md`, `CHANGELOG.md`. `plans/` and `deferred/` were not read.
2. Source-first: resolved each prompt anchor to the current file and symbol, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night caller → observation → ledger/scoring.
3. Read the per-tool provider argument key table (`src/farmbench/tools/input-schema-fallbacks.json` via `node`) for the risk tools to check handler/schema parity.
4. Read committed tests as corroboration only (not executed): e.g. `tests/unit/engine/insurance-night-wiring.test.ts`, `tests/insurance-claims.test.ts`, `tests/unit/engine/enh-slice-08b.test.ts`, `tests/unit/final-finance-schema-deadlines.test.ts`, `tests/unit/engine/insurance-night-wiring.test.ts` (`withDenial`).
5. Did **not** run `bun test`, the full check chain, or a provider. No fixed-seed dispatcher probe was authorized.

## Prompt anchor resolution

All anchors resolve in the current tree (file present, exported, and referenced beyond declaration). No missing anchor was found.

| Anchor | File | Exported | Caller/consumer found |
|---|---|---|---|
| `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` | yes | yes | `registry.ts` |
| `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries` | yes | yes | `registry.ts` |
| `src/farmbench/tools/registry/programs.ts#programsToolEntries` | yes | yes | `registry.ts` |
| `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` | yes | yes | `registry.ts` |
| `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` | yes | yes | `enroll_insurance` |
| `src/farmbench/engine/insurance-engine.ts#indemnityCents` | yes | yes | `indemnityCentsFromPolicy` |
| `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` | yes | yes | `report_crop_loss` |
| `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` | yes | yes | `insuranceSettlementNight`, `report_crop_loss` |
| `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` | yes | yes | `appeal_insurance_denial` |
| `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` | yes | yes | `lending-night.ts#settlementSweepsNight` |
| `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` | yes | yes | `insuranceSettlementNight` |
| `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` | yes | yes | `enroll_non_crop_policy` |
| `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy` | yes | yes | `findNonCropPolicy`, `get_insurance_status` |
| `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` | yes | yes | `nonCropObservedLoss` |
| `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` | yes | yes | `claim_non_crop_loss`, `get_non_crop_insurance` |
| `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss` | yes | yes | both non-crop claim handlers |
| `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | yes | yes | `openIncident`, `respondToIncident`, alerts |
| `src/farmbench/engine/emergency-response.ts#openIncident` | yes | yes | `open_incident`, `events.ts` auto-open |
| `src/farmbench/engine/emergency-response.ts#respondToIncident` | yes | yes | `respond_to_incident` |
| `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` | yes | yes | `labor-system.ts#runNightDomainPasses` |
| `src/farmbench/engine/emergency-response.ts#incidentAlerts` | yes | yes | `get_incident_status`, `observe-views.ts` |
| `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` | yes | yes | `claim_disaster_aid` |
| `src/farmbench/engine/programs.ts#evaluateExtendedProgram` | yes | yes | `apply_grant` |
| `src/farmbench/engine/programs.ts#acreageReportKey` | yes | yes | `file_acreage_report`, `apply_grant` |
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | yes | yes | `registry.ts` |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` | yes | yes | `createFinanceSystem` |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | yes | yes | `createFinanceSystem` |
| `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | yes | yes | `get_upcoming_obligations`, `project_cash_flow`, `observe-views.ts`, `buildObservation` |
| `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | yes | yes | `createFinanceSystem` |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | `systems.ts` |
| `src/farmbench/engine/fsa.ts#liquidationPriority` | yes | yes | `insolvencyRecovery` |
| `src/farmbench/engine/fsa.ts#debtDischarge` | yes | yes | `insolvencyRecovery` |
| `src/farmbench/engine/scoring.ts#bankruptcyReason` | yes | yes | dispatcher, snapshots, scoring |
| `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | yes | yes | `scoreFarmRun`, `season/attempt.ts`, `get_insolvency_status` |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | runner/session callers |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | provider loop / observation tools |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | observation assembly |
| `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` | yes | yes | `isKnownToolCode`, dispatcher validation |
| `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES` | yes | yes | `advanceIncidentsNight` |
| `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS` | yes | yes | `applyPlaybookAssetEffect` |
| `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR` | yes | yes | `applyPlaybookAssetEffect` |

## Re-check of "resolved since audit" items

| Item | Current source | Status |
|---|---|---|
| F16-01 state-derived claim documents | `report_crop_loss` ignores caller `documentsComplete`; `claimDocumentsFiledForCrop` reads acreage report + `program_doc:proof_of_loss:<crop>` | re-verified, with new F-RF-03 format trap |
| F16-02 `advanceIncidentsNight` per missed deadline | `lossDeadlineKeys` + `incidentLossOnceKey`, cap `MAX_UNMITIGATED_LOSSES` (4), `lossKeysDropped` disclosed | re-verified; F-RF-09 low key-label drift |
| F16-03 acre authority | `insuredAcresAuthority` bounds `enroll_insurance` and `claim_prevented_planting`; `farmAcreageForAid` | re-verified |
| F16-04 one active crop policy per year | `cropYearPolicies` gate in `enroll_insurance`; crop-year dedupe in `insuranceSettlementNight` | re-verified |
| F16-05 PP settles after final planting | `settlementDay = min(365, max(day+1, finalPlantingRunDay+1))` | re-verified |
| F16-06 non-crop annual cap | `nonCropAnnualCapCents` + `annualPaidCents` at claim and quote | re-verified |
| F16-07 sales-closing marker | `filed:insurance_sales_closing:<day>` stamped on enroll | re-verified; year scoping weak (F-RF-10) |
| F16-08 appeal window anchored to denial day | `denialAbsoluteDay` passed as `lossDay`/`denialDay` | re-verified; reachability issue F-RF-01 |
| F16-13 producer premium billed without re-subsidy | `insuranceBillingNight` charges `policy.premiumCents` | re-verified; wall still re-subsidises (F-RF-02) |

## Result-code registration spot check

- All tool-returned codes from the stage-2–5 handlers were checked against `TOOL_RESULT_CODES`: `UNKNOWN_POLICY`, `PRECONDITION_FAILED`, `DEADLINE_PASSED`, `UNSUPPORTED_CROP`, `VALIDATION_ERROR`, `INVALID_ACRES`, `ALREADY_FILED`, `LOT_REFUSED`, `MISSING_DOCUMENT`, `INSURANCE_CLAIM_LATE`, `APPEAL_DENIED`, `CLAIM_DENIED`, `NO_LOSS_RECORD`, `UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING`, `DISASTER_PREREQUISITE_MISSING`, `FUNDS_EXHAUSTED`, `RATES_PENDING`, `UNKNOWN_ID`, `UNKNOWN_FIELD`, `NO_FILING`, `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `CONSERVATION_NONCOMPLIANCE`, `INVALID_APPLICATION`, `ALREADY_APPLIED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `NOT_FOUND` — all present.
- Helper-only codes (`RECOVERY_CAP_EXCEEDED`, `UNVERIFIED_DOCUMENT`, `LATE_NOTICE` from `evaluateDisasterAid`; `CALLER_COST_REJECTED`, `PREAPPROVAL_REQUIRED` from `evaluateExtendedProgram`) are **not** in the union, but the tool paths map/avoid them so they do not reach the dispatcher as a code (mapped to `CLAIM_DENIED` / `VALIDATION_ERROR`; `CALLER_COST_REJECTED` requires a `declaredCostCents` the handler never supplies; `PREAPPROVAL_REQUIRED` requires `preapprovalRecords` the handler never supplies). Verified no leak in source; a future handler change could surface them.

## lat.md references read (all present)

`information-programs`, `events-markets`, `weather`, `runner-scripts`, `enterprise-economics`, `finance`, `finance-night`, `scoring`, `compliance-trade`, `environmental-systems`, `error-model`, `tool-catalog`, `tools`, `tool-plumbing`, `lat`, `provenance-integrity`; plus `README.md`, `CHANGELOG.md`.

## Limits of this pass

- Source-derived arithmetic can prove an impossibility (e.g. the day-365-only denial vs. a 365-day horizon) but cannot prove a dispatcher path succeeds.
- Committed tests were read but not run; their existence is `committed-artifact`, not proof of current runtime behaviour.
- No seed-1 terminal NAV, no outcome class, and no second-cycle execution were produced.

---

## Post-remediation verification (2026-12-31)

Narrow verification only: targeted test files and a single `biome check` over the touched files. No full-suite run, whole-repo type check, build, benchmark, golden regeneration, or live model provider run was performed.

### Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/engine/risk-first-insurance-v6.test.ts` | **14 pass / 0 fail** (covers F-RF-01, 02, 03, 04, 06, 07, 08, 09, 10) |
| `timeout 180 bun test tests/unit/engine/calibrated-finance.test.ts tests/unit/admin-fixes-programs.test.ts` | **17 pass / 0 fail** |
| `timeout 180 bun test tests/insurance-claims.test.ts tests/unit/engine/enh-prevented-planting.test.ts` | **14 pass / 0 fail** (includes F-RF-05 hyphenated-policy recompute) |
| `timeout 180 bunx biome check <all touched src/test files>` | **0 errors, 15 warnings** (pre-existing non-null-assertion warnings) |
| `timeout 180 bunx lat check` | **300 pre-existing errors**; none attributable to the edited `lat.md/finance-night.md` section |

### Pre-existing unrelated failures observed (not fixed here)

- `tests/unit/final-finance-schema-deadlines.test.ts` — 2 tests fail because referenced `plan-prompt/*.md` files are absent from the workspace.
- `tests/unit/tools/insurance-readiness-fixes.test.ts` — the non-crop `claim_non_crop_loss` test expects `CLAIM_DENIED` from a state with no recorded incident/event (receives `NO_LOSS_RECORD`, the F16-01 state-derived evidence contract).
- `tests/unit/engine/insurance-night-wiring.test.ts` — the two appeal tests enroll 100 acres against the 40-acre opening farm (`INVALID_ACRES`).
- `tests/unit/engine/tax-compliance-night.test.ts` and `tests/unit/engine/implementation-gaps-closure-phase3.test.ts` contain unrelated failing cases.

### Remediation evidence by finding

- F-RF-01: mid-season adjudication path and in-season appeal covered by the two `F-RF-01` tests in `tests/unit/engine/risk-first-insurance-v6.test.ts`.
- F-RF-02: payable-wall row equals `policy.premiumCents` and equals the Night `insurance` debit.
- F-RF-03: underscore proof id returns `VALIDATION_ERROR` with `acceptedFormat: 'proof_of_loss:<crop>'`; canonical proof id unlocks `report_crop_loss`.
- F-RF-04: field-scoped claim succeeds and writes only the named field's encumbrance; a field with a current-year stand is refused.
- F-RF-05: `tests/unit/engine/enh-prevented-planting.test.ts` hyphenated-policy recompute test passes.
- F-RF-06: signup window is run days 200–286 (`fsaSignupOpen`, `fsaElectionDeadlineFor(205) === 286`) and `apply_grant` accepts a day-205 election.
- F-RF-07: cancelled policy triggers `DISASTER_PREREQUISITE_MISSING` with `enablingTool: 'enroll_insurance'`.
- F-RF-08: `CLAIM_LATE` returns status `ok` and still discloses `noticeMet: false`, `readiness: 'late_notice'`.
- F-RF-09: first overdue Night records the missed absolute day key once; replay does not double-charge.
- F-RF-10: year-0 sales-closing marker does not satisfy year 1; a year-1 enrollment stamps a year-scoped marker.

### Stale artifacts

- FSA signup day constants (259/345 → 200/286 run days) and the payable-wall crop-premium amount changed. Any golden/reference artifact embedding those values is stale; it was not regenerated in this pass.


