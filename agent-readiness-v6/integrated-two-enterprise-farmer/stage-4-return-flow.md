# Stage 4 — Return flow

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

For cattle+crop: `manage_manure` haul/compost and `apply_manure` into soil nutrients. For bees+crop: honey harvest/grading into a saleable lot. Verify real state mutation, inventory identity, and no duplicate nutrient or product credit.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/manure.ts#manureToolEntries`, `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `fieldId`, `lotId`, `storageId` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | manure/apiary invokes | route to engine functions |
| Engine mutation | `src/farmbench/engine/manure-application.ts#calculateManureNutrients`, `src/farmbench/engine/manure-storage.ts#applyFinishedCompost`, `#advanceManureStorageNight`, `src/farmbench/engine/soil.ts#applyNutrients`, `src/farmbench/engine/apiary-quality.ts#honeyGrade` | nutrient ledger and graded honey lot |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (shared night domain passes); `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `advanceManureStorageNight` | compost advances at Night |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | lots/hive state valid |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | return-flow prerequisites visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | one nutrient credit; inventory lot valued once |

## Positive path

`calculateManureNutrients` derives nutrients from stored mass, `applyFinishedCompost` and `applyNutrients` mutate one soil nutrient ledger, and `advanceManureStorageNight` progresses compost once per Night. Apiary extraction mints a graded honey lot via `honeyGrade` with withdrawal-gated sale path.

## Negative / guard path

Applying finished compost requires an available lot and a valid field; repeated same-day application is rejected. Honey lots carry withdrawal hold (`state.apiaryContracts`/withdrawal gate) before sale, so a return-flow product cannot bypass quality/withdrawal checks.

## Findings

No stage-specific finding.
