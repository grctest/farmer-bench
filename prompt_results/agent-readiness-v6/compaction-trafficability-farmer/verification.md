# Verification - compaction-and-trafficability farmer

## What was done

- Read the non-test `lat.md/` docs, `README.md` and `CHANGELOG.md`.
- Traced trafficability, drainage, tillage, compaction and work windows in current source from tool entries through engine helpers, the scheduler and observation.
- Re-derived prior findings; CT-03 dropped as resolved, CT-01/CT-02/CT-04 re-verified.

## What was not done (and why)

- No `bun test`, full `check` chain or `lat check` (re-run rules).
- No live model provider and no dispatcher probe: runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` edits; only this target folder was written.

## Fixed setup record

Seed `1`; ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); 365-day / 1,460-tick horizon. Recorded for a future authorized probe; none was run.

## Evidence classes

- **source-verified** - all stage rows and findings.
- **committed-artifact**, **runtime-probed** - none.
- **historical** - prior audit ids as hints only.

## Environment limitations

No mount `EIO` encountered.

## Source map

- Tools: `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- Engine: `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour`; `src/farmbench/engine/tile-drainage.ts#installTile`, `#dailyTileDrainageMm`, `#drainageTrafficabilityGain`, `#drainedWaterloggingFactor`, `#tileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout`, `#effectiveDrainageCoefficientMmPerDay`, `#tileReopensField`; `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`, `#tillagePolicyFor`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/soil-grading.ts#compactionUplift`, `#compactionYieldFactor`, `#soilGradingQualityFactor`; `src/farmbench/engine/work-windows.ts#workWindowForDay`, `#advanceWorkWindowNight`, `#assessWorkWindow`, `#workWindowAlerts`, `#workWindowGate`, `#workWindowGateForOrder`, `#workWindowOperationForOrder`; `src/farmbench/engine/labor-system.ts#createLaborSystem`.
- Work orders: `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `#maybeActivateCropWorkOrder`; `src/farmbench/tools/registry-work-order-harvest.ts`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`.
- Cross-cutting: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Not covered

Runtime dispatcher behavior, seed-level profitability and full-year completion were not probed.
