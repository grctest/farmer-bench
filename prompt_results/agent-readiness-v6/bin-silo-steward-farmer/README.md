# Bin-and-silo steward farmer — agent readiness v6 (current-source re-audit)

**Overall verdict: Partially functional** — technical support partial; persona economics **not verifiable** from source.

## Run context recorded for all evidence

No dispatcher run, `bun test`, check chain, CLI command, script, or live model provider was executed. No `seed`, `rulesetId`, or opening-scenario id was recorded because no probe was run; horizon is the nominal 365-day `standard` season. Claims are **source-verified**, **committed-artifact**, or **historical**; nothing is **runtime-probed**.

## Technical support (source-verified)

Storage conditioning has live callers through the whole chain. `engine/market-system.ts:381-425` applies one canonical `drying.ts#grainNightShrinkLoss` formula with `binPrepSpoilageMultiplier`, `failedStorageSpoilageFactor`, moisture spread, staged-outdoor and storage-sensitive inputs; `advanceWetHoldingClocks`, `siloHeatingRisk` and `advanceStoredCropQuality` are called in the same Night pass. `storage-logistics.ts#binMixingDecision`, `#storageCapacityAvailable`, `#transferGrainLot` and `#rootQuantityCwt` are called by `tools/registry/storage.ts`; `drying.ts#aerateGrainLot` is called by the `aerate` action and posts one balanced fan-cost ledger entry. `elevator.ts#elevatorMoistureDisposition`, `#inspectionDefectReveal`, `#settlementGradeAfterStorage` and `market-sale-paths.ts#settledLotPriceCents` cover the sale outlets. Support is partial because fan cost is caller-supplied and heating risk is advisory rather than priced into shrink.

## Economic viability (not verifiable from source)

No fixed-seed persona run; the published reference is a **committed-artifact** for the scripted driver only. Spoilage avoidance and grade value are source mechanisms, not measured returns.

## Severity counts

Critical 0 · High 1 · Medium 2 · Low 1

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (technical) |
| 2 | Preparation | [stage-2-preparation.md](stage-2-preparation.md) | Fully functional (technical) |
| 3 | Intake | [stage-3-intake.md](stage-3-intake.md) | Fully functional (technical) |
| 4 | Holding | [stage-4-holding.md](stage-4-holding.md) | Partially functional |
| 5 | Failure interaction | [stage-5-failure-interaction.md](stage-5-failure-interaction.md) | Fully functional (technical) |
| 6 | Quality aging | [stage-6-quality-aging.md](stage-6-quality-aging.md) | Fully functional (technical) |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **H-42-1:** `aerateGrainLot` (`drying.ts:1281`) computes fan cost from caller-supplied `fanCostCentsPerHour` with no catalog authority or bound, so free or ruinous aeration is caller-controlled.
- **M-42-2:** `siloHeatingRisk` (`market-system.ts:411`) produces notices/observations only; it does not enter `grainNightShrinkLoss`, so a heating bin carries no extra shrink beyond the moisture curve.
- **M-42-3:** `binPrepSpoilageMultiplier` freshness is keyed by prep-record day, so a re-prep while grain is in the bin can refresh the multiplier without an empty-bin check at the engine seam.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
