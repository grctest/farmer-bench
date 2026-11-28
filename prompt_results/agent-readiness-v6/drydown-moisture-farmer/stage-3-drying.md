# Stage 3 — Drying (grain dry-down and moisture farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`manage_storage` (`estimate`/`dry`/`dry_batch`) and `store_grain` (M/A/E) trace batch capacity, accepted/overflow bushels, target moisture, fuel/cost, heat damage, grade and one ledger posting; caller throughput/fuel/rate cannot fabricate cheaper drying.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `manage_storage` (M/A/E) | `storage.ts#manage_storage:1506` | source-verified |
| `store_grain` (M/A/E) | `storage.ts#store_grain:1538` | source-verified |
| Drying helpers | `drying.ts#estimateDrying:132/#dryGrainLot:436/#planDryerBatch:590/#dryerBatchFuelGallons:538/#safeStorageMoisture:91` | source-verified |
| Inline dryer resolver | `storage.ts#storageToolEntries` | source-verified |

## Complete trace

- **Public tool/action & schema:** `estimate`/`dry`/`dry_batch` actions on `manage_storage`, M/A/E.
- **Registration & availability:** `storage.ts#storageToolEntries`, gated by lot inventory/cash.
- **Handler:** inline dryer resolver uses engine helpers; caller throughput/fuel/rate are not settlement truth (ignoredArgs).
- **Engine mutation:** lot moisture/target updated; accepted vs overflow bushels reconciled; integer quantities.
- **Scheduler/Night caller:** drying is synchronous; Night shrink uses `grainNightShrinkLoss` (stage 5).
- **Persisted state/invariants:** unique batch IDs; partial-capacity results reported as partial, not full success.
- **Observation/alert:** overflow and heat damage surfaced in response.
- **Ledger/NAV settlement:** fuel/cost posts once; retries cannot dry/charge the same bushels twice.
- **Exact source symbols:** `storage.ts#storageToolEntries`, `drying.ts#dryGrainLot/#planDryerBatch/#dryerBatchFuelGallons`.

**No finding.** Quantity integrity and caller-argument guards are source-supported.
