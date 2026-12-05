# 91 — Verification

## Method (operator constraints honored)

- Tools used: read/glob/grep and `lat_locate` only. **No bash/shell, no tests, no lint/typecheck, no `lat check`, no scripts, no providers.** Runtime behavior is labeled **not re-probed** throughout; no seed was executed.
- Read in full: the three prompt files' relevant prompt (91), `README.md`, `CHANGELOG.md`, `lat.md/flowers.md`, `lat.md/information-programs.md`, `lat.md/tool-catalog.md` (partial), plus §1 focus docs via targeted grep/read. `lat.md/` direct listing confirms `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` are absent as files (the prompt §1 names them as leads; absence itself noted in README).
- `lat_locate` was attempted with several queries; all returned "No sections matching query", so direct reads substituted (per prompt §1 fallback).

## Symbol / caller verification (grep-verified unless noted)

| Symbol | Exists | Live callers found |
|---|---|---|
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | yes (`tools/registry.ts:584,771,837,745`) | registry construction; duplicate-name throw (`641-650`) |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | yes (`runner/tool-validation.ts:106`, `tools/registry-types.ts:358`, `runner/dispatcher.ts:967`) | dispatcher core path |
| `acreageReportKey` / `parseAcreageReportKey` / `filedAcreageFor` / `acreageReportDayFor` / `acreageReportTimely` | yes (`programs.ts:895,909,995,953,983`) | finance handler, `postFsaArcPlc`, readout, `get_programs` |
| `fsaPlantedAcresForCrop` / `acreageSpotCheck` / `FSA_ACREAGE_SPOT_TOLERANCE_PCT` | yes (`1051,1580,855`) | Night + `fsaPaymentReadout` |
| `programDocumentClosure(Status)` / `fsaDocumentClosureReady` / doc keys | yes (`720,793,758,738,746`) | `close_program_documents`, Night gate `1465` |
| `normalizeProgramId` / `programStackingConflict/Allowed` | yes (`54,78,108`) | `apply_grant` handler |
| `fsaEligibility` / `plcPaymentCents` / `arcPaymentCents` | yes (`283,327,356`) | eligibility: `apply_grant`, `get_programs` only — **not** Night (91-A04) |
| `postFsaArcPlc` | yes (`1400`) | `settlementSweepsNight` (`lending-night.ts:142`) ← finance-system Night (`finance-system.ts:197`) |
| `fsaReceivableValuation` / `fsaNetPaymentCents` | yes (`388`, `calibrated-finance.ts:318`) | readout preview + Night (due⇒0 haircut) |
| `grantReceiptsNight` | yes (`transfers-night.ts:224`) | `finance-system.ts:188` |
| `fsaElectionDayFor` / `fsaSignupOpen` / deadline constants | yes (`programs.ts:129`, `calibrated-finance.ts:301,323-327`) | readout, apply handler, alerts (divergent — 91-A01) |
| `buildObservation` / `noticeEnablingTool` equivalents | alerts in `observe-alerts.ts:858-885` | deadlines publish 345+30 (91-A01) |
| `scoreFarmRun`/`assembleNav`, invariants hub | yes (`scoring.ts:679+`, `state/invariants.ts`) | receivables par; no program-key invariant (91-A12) |

## Limitations

1. Generated fallback schema key lists live in single-line `tools/input-schema-fallbacks.json`; the read tool truncates lines >2000 chars and grep records overflowed, so per-tool generated keys (e.g. whether `filedAcres`/`commodity` are in the provider-visible schema for `file_acreage_report`) could not be enumerated under the allowed tools. Construction logic was verified instead (`registry.ts:262-275,599-636`; `fallbackArgKeysFor` unions `raw.tools` + COMMON keys incl. `crop/acres/yearIndex/programId`, `input-schema-fallbacks.ts:771-985`). This is recorded as a verification gap, not a finding.
2. Scheduler re-activation of queued work orders was traced only where code was read; end-to-end dispatcher success is **not** claimed anywhere (source-only audit per prompt §6).
3. Committed artifacts (`README.md` reference seeds) are labeled committed-artifact and were not treated as this persona's profitability evidence.

## Constraint compliance

Writes confined to `prompt_results/agent-readiness-v6/acreage-report-spot-check-farmer/`. No source/tests/catalogs/`lat.md/`/prompts modified. No shell executed by the auditor.
