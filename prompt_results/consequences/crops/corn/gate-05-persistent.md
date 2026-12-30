# Gate 5 — Persistent

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Partially functional.** Corn stand failure, compaction, weed
seedbank, rotation/pathogen pressure, lot moisture/grade, wet-holding clocks and
ledger balances persist across ticks and (except where noted) the year boundary.
Two persistence gaps: unharvested corn has no carryover marker/history row (F1),
and the persistent `stand.shatterPct` is not consumed by the NAV mark (F3).

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon with a 730-day rollover check. Evidence class
`source-verified`; no runtime probe.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `terminate_crop`, `store_grain`, `manage_storage`, `get_field_status`, `get_observation`, `get_upcoming_obligations`. |
| Registration / availability | All registered and phase-gated; `get_field_status`/`get_observation` are `'*'`. |
| Handler | `createPlantingWorkOrder`/`createHarvestWorkOrder`; `storageToolEntries`; `observeToolEntries`; `observabilityToolEntries`. |
| Engine mutation | `advanceCropStandTick` writes `shatterPct` and `qualityHistory`; `agronomy.ts` writes `seedbank`, `compaction`, `soil`, failed stage; `storage-logistics.ts` persists `storageQuality`; `market-system.ts` persists lot quantity/grade. |
| Scheduler / Night caller | `runTick` canonical systems; `market-system.ts` Night pass; `runNightAutomations`. |
| Persisted state | see below. |
| Observation / alert | `observe-alerts.ts` rollover alerts (pumpkin/dry_bean only); standing-shatter alert; `get_field_status`. |
| Recovery action | `terminate_crop` (clears stand) / `plant_field` replant; `manage_storage`; `repair_machine`. |
| Buyer / disposal gate | `effectiveGradeForLot` persists sample grade at sale; `storagePestBuyerGate`. |
| Ledger / NAV settlement | `postLedgerEntry`; `computeNav`/`forcedLiquidationBreakdown`. |
| Exact source symbol | `src/farmbench/engine/phenology.ts#advanceCropStandTick`; `src/farmbench/engine/agronomy.ts`; `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#hasUnharvestedHistoryMarker`, `#unharvestedCarryoverFitnessFactor`; `src/farmbench/engine/scheduler/carry-over.ts#writeCarryOverFieldMarker`, `#carryOverFieldMarkers`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`; `src/farmbench/engine/scoring.ts#cropAssetValues`, `#FORCED_LIQUIDATION_HAIRCUTS`. |
| Evidence class | `source-verified`. |

## What survives

| State | Survives next tick | Survives phase boundary | Survives crop-year rollover |
|---|---|---|---|
| `field.cropStand.stage`, `gddAccrued`, `cumulativeQuality`, `biologicalYieldPerAcre` | yes | yes | **yes** — no code clears stands at day 365 (only `terminate_crop`/harvest remove it); `cropStand.plantingYear` is retained; `daysPastMaturityForStand` uses absolute ordinals so delay grows across years |
| `field.cropStand.shatterPct` | yes | yes | yes (but not reflected in NAV, F3) |
| `field.soil`, `compaction`, `weedSeedbank`, `herbicideCarryover`, `phosphorusStratification`, `erosionLossKgHa` | yes | yes | yes (bounded arrays/percentages; see `agronomy.ts` and `assertFieldChemicalState`) |
| `field.fieldHistory` / `zoneHistories` | yes | yes | yes, bounded to most recent 4 seasons (`withFieldHistory`/`takeLast`) |
| Failed stand | yes (`stage:'failed'`) | yes | yes; `plant_field` requires `replant:true` and `plant` applies a fresh stand |
| Lot `moisturePct`, `grade`, `storageStructureId`, `storageQuality`, `wetHoldingHours`, `grainTemperatureC` | yes | yes | yes (inventory/lot has no year reset) |
| `coStoredMateRiskIndexes` | yes | yes | yes (recomputed nightly) |
| `ledger`/`finance.cashCents`, receivables, liabilities | yes | yes | yes (`postLedgerEntry`, `assertStateInvariants`) |
| Unharvested corn marker | **no** | **no** | **gap** — `UNHARVESTED_HISTORY_MARKERS` has only `pumpkin` and `dry_bean`; `writeCarryOverFieldMarker` is a no-op for corn/`corn_early`; `observe-alerts.ts` only names `unharvested_pumpkin`/`unharvested_dry_bean` |

## Year-boundary checks

- **Day 365**: the agronomy tick passes through `advanceCropStandTick` with the
  same `qualityHistory`; `daysPastMaturityForStand` uses
  `yearIndex*365 + day`, so maturity crossing and shatter continue rather than
  resetting. `writeCarryOverFieldMarker` is called for the marked crops only.
- **Day 730**: a 730-day run is supported by `runTick`; the stand remains unless
  harvested/terminated; neither `weedSeedbank` nor compaction has a reset
  (`advanceWeedSeedbank` decays but does not zero; `compaction` is relieved only
  by freeze-thaw/biology at ~0.999/day, not a year reset).
- **Phantom crop**: the stand persists and blocks `FIELD_OCCUPIED`, so it cannot
  be silently replanted or duplicated as a second lot. However, an unharvested
  stand already contributes to `cropAssetValues` (F3), so the *value* has a
  phantom component even though no cash lot is minted.
- **No silent reset of debts/lots**: lot quantity/grade and ledger cash are
  stable; `assertStateInvariants` enforces ledger-cash parity and non-negative
  quantities on each read.

## Checks that fail

1. **Unharvested corn carryover is absent** — no no-yield field-history row at
   planting or at day 365, so `hasUnharvestedHistoryMarker` is false,
   `unharvestedCarryoverFitnessFactor` is 1, and `carryOverFieldMarkers` returns
   no `unharvested` entry for corn. `terminate_crop` also removes the stand
   without writing any history row, so the unharvested season disappears from
   the rotation ledger once the stand is cleared.
2. **Shatter is persisted but unvalued** — `crop-valuation.ts` (line 42)
   computes `growingCropValueCents` from `biologicalYieldPerAcre`, not from the
   persisted `shatterPct`. So the persistence is real but not consumed by NAV.
3. **Zoned carryover** — `plantZone` never reads `field.fieldHistory` for
   `unharvestedCarryoverFitnessFactor`; even adding corn to the marker map would
   not price the default zoned path until `plantZone` reads it (part of F1/F2).
