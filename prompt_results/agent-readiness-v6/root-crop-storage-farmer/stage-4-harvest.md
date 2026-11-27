# Stage 4 — Harvest

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`harvest_field`: trace `potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality`, harvest damage/rock ingestion, tare shrink, root units (`cwt`/`t`), grade, and `storageQuality` onto the exact lot.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`harvest_field`) | one registration |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | `field_id/fieldId` required |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | required alternatives |
| Handler | harvest invoke → work order | binds machine/operator or queues |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#harvestQualityOverlay`, `src/farmbench/engine/crop-quality.ts#potatoBlightQuality`, `#potatoCureOutcome`, `#sugarBeetQuality`, `#harvestQualityOverlay`, `src/farmbench/engine/harvest.ts#harvestToInventory` | graded lot with `storageQuality` and root units |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | completion at work-order resolution |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | integer root quantities |
| Observation | `get_field_status` | harvest readiness visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | lot value enters NAV once |

## Positive path

`harvestQualityOverlay` computes potato cure/storability from soil temperature, delay, blight pressure, and cumulative quality; sugar-beet sugar content, tare, and storability; grade and `quantityFactor: 1 - tarePct/100` attach `storageQuality` (`curingDays`, `storability`, `storageLossPct`) to the lot using root weight units. `potatoBlightQuality` reads persisted blight pressure from `field.cropQuality`.

## Negative / guard path

`checkApplicationLabel`/`harvestAllowed` block harvest under REI or label restrictions; failed harvest creates no lot. Root units are not silently converted to bushels at this stage.

## Findings

No stage-specific finding.
