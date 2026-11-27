# Stage 6 — Inspection

## Stage verdict: Not functional

Waste-duty sampling, inspection outcomes, notice fines and pollution liability are pure published helpers with no live caller and no inspection tool.

## Scope

Trace waste-duty sampling, inspection outcomes, notices/fines and live callers; do not assume a published inspection helper runs.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_waste_status` operations `*`; `record_spill` operations; no `get_waste_inspection` tool in registry | source-verified |
| Provider schema/fallback/aliases | read-only waste keys admitted; no inspection action | source-verified |
| Dispatcher validation | standard | source-verified |
| Handler | `advanceWasteNightTick` (waste-system.ts:274-...) notices a missed collection but never samples duties or posts notice fines | source-verified |
| Engine | `sampleWasteDutiesForInspection` (waste-system.ts:474) called only by `wasteInspectionOutcome` (539), which itself has no caller; `noticeFineCents` (219), `noticeToComplyPassed` (210), `pollutionLiabilityCents` (508), `WASTE_DUTY_REGULATIONS` (404) are definition/export-only | source-verified |
| Night caller | `advanceWasteNightTick` from Night domain passes; no inspection slot | source-verified |
| Persisted state/invariants | `extendedSystems.waste` validated by `assertWasteState` (invariants-waste.ts:7) | source-verified |
| Observation | `get_waste_status` shows deadlines, not inspection outcomes | source-verified |
| Ledger/NAV/scoring | no inspection fine or liability posting exists | source-verified |

## Positive path

No live positive path: an agent cannot trigger a sampled inspection or read an outcome through the public dispatcher.

## Negative/guard path

An overdue waste duty produces only a `COLLECTION_MISSED` notice; no notice-to-comply fine accrues.

## Findings

- **DS-B (High):** add a `wasteInspectionNight` opener beside `advanceWasteNightTick` in `src/farmbench/engine/waste-system.ts` and register it in `src/farmbench/engine/finance-system.ts#createFinanceSystem`, plus a read-only `get_waste_inspection` tool in `src/farmbench/tools/registry/operations.ts#operationsToolEntries`, wiring `wasteInspectionOutcome`, `noticeFineCents` and `pollutionLiabilityCents` with balanced `fines`/`cash` postings.
- **DS-F (Medium):** `spillReportable`/`spillResponseMet` (waste-system.ts:125,136) are also unwired; call them from `record_spill` in `src/farmbench/tools/registry/operations.ts#operationsToolEntries` and `advanceWasteNightTick`.

Source label: source-verified throughout. No runtime probe was run.
