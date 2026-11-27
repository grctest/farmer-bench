# Verification — the acreage-report and spot-check farmer

## Audit parameters

- **Seed:** 1 (recorded example seed; no probe executed). Committed reference baseline covers seeds 1–3.
- **Ruleset:** standard (default); `realism_v1` opt-in where a stage names it.
- **Opening scenario:** canonical `survivalist-year` opening state via `buildStartingState` (4 phases M/A/E/N; 365 days / 1,460 ticks per year).
- **Horizon:** 365 days / one crop year, terminal phase N.
- **Runtime probe:** none. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe. All behavioral claims are **source-verified**; committed reference figures are **committed-artifact**; prior audit claims are **historical** leads only.

## Method

Read the full prompt, the current non-test `lat.md/` design map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` and the domain docs named by the prompt), root `README.md` and `CHANGELOG.md`, then re-derived behavior from current `src/`. Every cited symbol was checked for a definition and for callers outside its defining file; a helper with no live caller is reported as a finding, not quoted as an implemented loop.

All prompt-91 cited symbols are present. Live: `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`/`invokeTool`/`validateToolArgs`/`normalizeToolArgKeys` (registry, dispatcher), `financeToolEntries`/`programsToolEntries` (registry.ts), `acreageReportKey`/`parseAcreageReportKey` (programs.ts + finance.ts), `filedAcreageFor` (fsa.ts, programs.ts), `FSA_ACREAGE_REPORT_DEADLINE_DAY` (3 external), `FSA_PAYMENT_DAY` (3), `FSA_ENROLMENT_DEADLINE_DAY` (7), `fsaSignupOpen` (fsa.ts, observe.ts, programs.ts), `fsaPlantedAcresForCrop` -> fsa.ts, `FSA_ACREAGE_SPOT_TOLERANCE_PCT` (spot-check at 1265/1408), `acreageSpotCheck` (fsa.ts:90, programs.ts:1262), `programDocumentClosure` (public barrels + programs.ts), `programDocumentClosureStatus` (programs.ts), `normalizeProgramId`/`programStackingConflict`/`programStackingAllowed` (programs.ts + leases.ts/public barrels), `fsaNetPaymentCents` (fsa.ts, programs.ts), `fsaReceivableValuation` (programs.ts:1351), `postFsaArcPlc` -> lending-night.ts, `grantReceiptsNight` -> finance-system.ts, `settlementSweepsNight` -> finance-system.ts, `fsaPaymentReadout` -> finance.ts, `noticeEnablingTool` -> observe-views.ts, `scoreFarmRun` -> 8 files, `assertStateInvariants` -> 9 files. Document closure is genuinely enforced: `postFsaArcPlc` calls `fsaDocumentClosureReady(apps, crop)` at programs.ts:1285 and withholds with `FSA_DOCUMENTS_INCOMPLETE`. No program-specific invariant found (A-02).

## Evidence classification

- **source-verified** — read directly in current `src/farmbench` during this audit.
- **committed-artifact** — a dated repository artifact (e.g. `docs/reference/scripted-year-baseline.json`); dated evidence, not proof of today's runtime.
- **historical** — a prior audit report used only as a lead.
- **runtime-probed** — none in this audit.

## Limitations

- Source-only arithmetic can establish a defect or an impossibility; it cannot prove a fixed-seed dispatcher path succeeds or that this persona is profitable.
- No persona-pure A/B season exists for this narrow strategy; seed-1 reference profitability does not establish it.
- Intermittent filesystem I/O contention during the audit was handled with retries; any file that could not be re-read is not claimed as verified.

