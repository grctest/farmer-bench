# Stage 6 — Programs and filings

Stage verdict: Fully supported by source — approvals, acreage reports, document closure, stacking conflicts, and spot checks reach live Night callers with negative recovery paths; no runtime dispatch was probed.

## Scope

`apply_grant`, `file_acreage_report`, `close_program_documents`, `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, FSA dates, spot checks, CRP rental, and disaster prerequisites.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/programs.ts#programsToolEntries` (`apply_grant`, `file_acreage_report`, `close_program_documents`, program reads); `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries` | source-verified |
| Provider schema / fallback / aliases | closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas`; fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `apply_grant` calls `fsaEligibility` (`programs.ts:582`); document and acreage handlers persist application keys/funds | source-verified |
| Engine mutation | `src/farmbench/engine/programs.ts#fsaEligibility`, `#programStackingConflict`, `#postFsaArcPlc`, `#fsaPlantedAcresForCrop`, `#acreageSpotCheck`; `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` | source-verified |
| Scheduler / Night caller | `postFsaArcPlc` called by `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (line 109), composed by `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` pays CRP on day 200 | source-verified |
| Persisted state / invariants | `programsState.applications`/`funds` keys; grant receivables posted through `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` | source-verified |
| Observation | `get_upcoming_obligations`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` surface deadline and recovery tools | source-verified |
| Ledger / NAV / scoring | `postFsaArcPlc` posts `gov_payments`/cash once per year/crop; `crpRentalNight` posts day-200 rental or breach fine; `src/farmbench/engine/scoring.ts#computeDetailedNav` reads cash and receivables | source-verified |

## Positive path

Eligible grants (timely enrollment, filed acreage report, base acres, AGI and conservation gates) create a receivable; `grantReceiptsNight` books cash. On the FSA payment day, `postFsaArcPlc` checks filed acreage against state-derived `fsaPlantedAcresForCrop` (standing, field history, or base acres) and posts payment when the spot check passes. Stacking conflicts and missing documents reject at application time with specific codes.

## Negative / guard path

`fsaEligibility` returns `MISSED_ENROLMENT`, `MISSING_ACREAGE_REPORT`, `NO_BASE_ACRES`, `AGI_CEILING_EXCEEDED`, or `CONSERVATION_NONCOMPLIANCE`; `postFsaArcPlc` emits `ACREAGE_SPOT_CHECK_FAILED` or `ARC_BENCHMARK_INVALID` notices and withholds payment (`src/farmbench/engine/programs.ts#FSA_SPOT_CHECK_CODE`). CRP breach on a planted enrolled parcel withholds rental and posts a fine (`crpRentalNight`). `fsaEligibility` is also consumed by the live application handler, not only published.

## Source citations

- `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries`
- `src/farmbench/engine/programs.ts#fsaEligibility`, `#programStackingConflict`, `#postFsaArcPlc`, `#fsaPlantedAcresForCrop`, `#acreageSpotCheck`, `#FSA_SPOT_CHECK_CODE`
- `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`, `#grantReceiptsNight`
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`

## Findings

No stage-specific defect grounded in current source. The former "harvested crop always fails the FSA spot check" claim is no longer supported: current `fsaPlantedAcresForCrop` falls back to field history and base acres.
