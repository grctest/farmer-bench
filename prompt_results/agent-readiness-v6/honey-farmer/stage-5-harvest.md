# Stage 5 — Harvest (honey)

**Stage verdict:** Partially functional.

**Scope:** Evening `manage_bees harvest` mints `honey_extracted` lb lots after capacity/contract/withdrawal/labor/grade/storage checks; advisory `extraction`/`extraction_plan`, `grade`/`honey_grade`, `storage`/`dry_storage`, `forage`/`forage_report`, `standing`/`buyer_standing`.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | source-verified | Evening harvest registered. |
| Provider schema / aliases | `src/farmbench/tools/livestock/bees.ts#beesToolEntries` | source-verified | Group registration. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Evening phase gate. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction` | source-verified | Advisory extraction path. |
| Engine mutation | `src/farmbench/engine/apiary-quality.ts#harvestCapacity` (763), `#honeyGrade` (123), `#extractionLabour` (178) | source-verified | Grade/capacity/labor. |
| Scheduler / Night caller | `src/farmbench/engine/bees.ts#createApiarySystem` | source-verified | Colony honey accrual. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified | Lot/contract bounds. |
| Observation | `src/farmbench/engine/observe-views.ts` | source-verified | Grade/storage views. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Extraction labor posts. |

## Positive path

Evening harvest checks capacity, contract, withdrawal, grade and storage and mints a graded `honey_extracted` lb lot with chain-audit rows and a posted extraction labor cost.

## Negative / guard path

`extraction`/`extraction_plan` reduce colony honey and book labor but do not mint an inventory lot; only the harvest action creates a saleable lot. Grade and standing actions are state-derived reads. Caller-supplied moisture/purity values are source-verified to be present in the extraction path; no runtime claim about overriding grade is made here.

## Findings

- None stage-unique source-verified beyond HNY-03's downstream sale gate; see [findings-and-fixes.md](findings-and-fixes.md).
