# Verification — acreage-report spot-check farmer audit (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of the prompt, non-test `lat.md/*.md` (incl. `information-programs.md`, `land-water.md`, `compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Source reads/symbol searches for every prompt section-4 symbol: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `financeToolEntries`, `programsToolEntries`, `acreageReportKey`, `parseAcreageReportKey`, `filedAcreageFor`, `FSA_ENROLMENT_DEADLINE_DAY`, `FSA_ACREAGE_REPORT_DEADLINE_DAY`, `FSA_PAYMENT_DAY`, `FSA_CALIBRATED_RULES`, `fsaSignupOpen`, `fsaPlantedAcresForCrop`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT`, `acreageSpotCheck`, `fsaPaymentReadout`, `programDocumentClosure`, `programDocumentClosureStatus`, `programDocFiledKey`, `programDocsClosedKey`, `filedProgramDocuments`, `normalizeProgramId`, `programStackingConflict`, `programStackingAllowed`, `fsaEligibility`, `plcPaymentCents`, `arcPaymentCents`, `postFsaArcPlc`, `fsaReceivableValuation`, `fsaNetPaymentCents`, `settlementSweepsNight`, `grantReceiptsNight`, `buildObservation`, `noticeEnablingTool`, `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun`, `assertStateInvariants` — **source-verified**. Confirmed no `assertProgramsState` and no `receivableHaircutPct` symbol; confirmed `get_fsa_payment` returns `acreageSpotCheck` at `finance.ts:1287`.
- Counterfactual `v6-filing-accuracy-farmer` (`runner/lifecycle-drivers-environmental.ts:1668-1676`) and `CHANGELOG.md:16` — **committed-artifact**. Prior v6 folder used only as **historical** lead.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no operator authorization) — runtime **not runtime-probed**; no runtime success claimed.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — read directly from current `src/`/`lat.md/` on 2026-11-29.
- **committed-artifact** — checked-in CHANGELOG/reference artifact (dated evidence).
- **runtime-probed** — reserved; not used.
- **historical** — prior report, used only as a lead.

## Finding-status changes versus the prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| A-01 deadline contradiction | still open | source-verified |
| A-02 no program invariant | still open | source-verified |
| A-03 no filing preview | still open; partial mitigation via read tool | source-verified (`finance.ts:1287`) |
| A-04 haircut provenance | still open | source-verified |

No `lat.md/` changes were made, so `lat check` was not run. No files outside the eight assigned folders were modified.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `FSA_ENROLMENT_DEADLINE_DAY`, `fsaSignupOpen`, `fsaElectionDayFor`, `fsaPaymentReadout#acreageSpotCheck`, `programDocumentClosure`, `programStackingConflict`, `fsaReceivableValuation`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
