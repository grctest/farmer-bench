# Verification - seedbed and plant-population farmer

## What was done

- Read the non-test `lat.md/` docs, `README.md` and `CHANGELOG.md`.
- Traced establishment in current source: read tools, planting order builders (whole-field and zoned), activation/binding, completion/stand creation, agronomy threats, valuation and settlement.
- Re-derived prior findings; SP-03 dropped as resolved; the rest re-verified.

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

- Tools: `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`.
- Planting: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`, `#resolveSeedInventory`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `#maybeActivateCropWorkOrder`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`.
- Engine: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyPlantCompletion`, `#plateMeterEstablishmentFactor`; `src/farmbench/engine/phenology.ts#createCropStand`; `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#frostKillFactor`, `#replantTriggered`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`; `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#fieldCapacityMmForTexture`; `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`; `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`, `#consumeSeedInventoryForPlantOrder`.
- Cross-cutting: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Not covered

Runtime dispatcher behavior, seed-level profitability and full-year completion were not probed.
