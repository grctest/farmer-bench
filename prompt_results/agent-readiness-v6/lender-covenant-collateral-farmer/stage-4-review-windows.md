# Stage 4 — Review windows

## Stage verdict

Partially functional. Package filing, review-window deadlines, rollover and line-freeze recovery are wired to engine and ledger; no runtime replay of day-boundary windows was executed (source-verified; runtime not re-probed).

## Scope

Verify `file_lender_package` and `get_lender_status`: recognized documents, duplicate filing, incomplete-package limit/spread effects, day-1/30/275/306 boundaries, rollover decisions and frozen-line recovery.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `file_lender_package` in `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `documents`, `filedDocuments` in fallback keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `financeCreditToolEntries` filing invoke; `LENDER_PACKAGE_DOCUMENTS` vocabulary. | source-verified |
| Engine mutation | `src/farmbench/engine/lender.ts#lenderPackageStatus`, `#operatingLineRollover`, `#rolloverOperatingLine`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`. | source-verified |
| Scheduler / Night caller | Review-window and interest Night passes. | source-verified |
| Persisted state / invariants | Filed document markers, line freeze state; `assertStateInvariants`. | source-verified |
| Observation | `lender:review` named deadline with `file_lender_package` enabling tool at `observe-alerts.ts:663-668`. | source-verified |
| Ledger / NAV / scoring | Incomplete-package rate spread via Night; interest/fees via `postLedgerEntry`. | source-verified |

## Positive path

The agent files a complete package inside the window, preserving the line and avoiding spread; a frozen line rolls over after a later complete filing.

## Negative / guard path

Re-filing merges prior documents; an incomplete package applies limit/spread effects; duplicate filing does not double-charge. No defect confirmed.

## Citations

`src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; `src/farmbench/engine/lender.ts#lenderPackageStatus`, `#operatingLineRollover`, `#rolloverOperatingLine`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`; `src/farmbench/engine/observe-alerts.ts:663-668`.

## Stage findings

No stage-specific defect confirmed (source-verified).
