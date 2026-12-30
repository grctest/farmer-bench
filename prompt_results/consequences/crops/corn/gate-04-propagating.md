# Gate 4 — Propagating

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Partially functional.** Corn losses propagate through the real
coupling seams that exist (co-stored bin mates, next-season rotation/pathogen/
weed/seedbank, shared machines and crew, spray drift, buyer standing and credit).
Corn has no direct field-to-field disease aerosol path; cross-field propagation
is through shared bins/equipment/crew, drift, buyer standing and the rotation
legacy on the same field.

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon (730 for next-season). Evidence class
`source-verified`.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `spray_field`, `scout_field`, `harvest_field`, `store_grain`, `manage_storage`, `sell_spot`, `settle_elevator`, `hire_contractor`, `assign_task`, `get_field_status`. |
| Registration / availability | Phase/domain filtered in `TOOL_REGISTRY`; all live. |
| Handler | `fieldWorkToolEntries`; `storageToolEntries`; `logisticsToolEntries`; `nativeLabor`/`scheduler` handlers; `community`/buyer handlers. |
| Engine mutation | `binMixingSpoilageShare`/`binMixingSpoilageLoss` and `coStoredContagionUplift` add mate spoilage; `rotationPathogenPressure`/`continuousCornYieldFactor` price the next crop; `advanceWeedSeedbank` carries seedbank; `applySprayDriftComplaints`/`driftDepositionFactor` charge neighbours; `applyCropNutrientUptake` draws the shared soil pool; `outOfService`/`readyTick`/`repair` propagates machine downtime. |
| Scheduler / Night caller | `runTick` agronomy and market systems; `scheduler` capacity/machine binding; `market-system.ts` Night pass; `finance/` Night standing. |
| Persisted state | `field.weedSeedbank`, `field.compaction`, `field.fieldHistory`/`zoneHistories`, `soil` N/P/K/water, `inventory` co-stored lots and `coStoredMateRiskIndexes`, `machinery` condition/downtime, `reputation`/buyer standing, `ledger`. |
| Observation / alert | `get_field_status` `rotationPathogenPressure`, `weedRisk`, `soil`; `observe-alerts.ts` infection, storage heating, drift; `get_weather`/work-window alerts. |
| Recovery action | `manage_storage` `move` (isolation), `prep_bin`, `bait`, `aerate`; `spray_field`; `repair_machine`; `scout_field`; `terminate_crop`; `clean_bin`. |
| Buyer / disposal gate | `storagePestBuyerGate`, `lienSaleGuard`, `settledLotPriceCents` (same truth for every buyer), `donate` inventory write-off. |
| Ledger / NAV settlement | `postLedgerEntry` for `storage`/`repair`/`crop_protection`/`crop_sales`; `computeNav`/`forcedLiquidationBreakdown` including environmental quality and soil. |
| Exact source symbol | `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#binMixingSpoilageLoss`, `#siloHeatingRisk`, `#transferGrainLot`; `src/farmbench/engine/drying.ts#coStoredContagionUplift`, `#CO_STORAGE_ISOLATION_COST_CENTS`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#rotationWeedPressure`; `src/farmbench/engine/yield.ts#continuousCornFactorForHistory`, `#continuousCornYieldFactor`, `#soilMemoryYieldFactor`; `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; `src/farmbench/engine/agronomy.ts#isTrafficable`; `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`; `src/farmbench/engine/weather.ts#driftDepositionFactor`. |
| Evidence class | `source-verified`. |

## Propagation paths

1. **Co-stored bin mates.** `store_grain` rejects a moisture spread >2 points
   (`BIN_MOISTURE_SPREAD_LIMIT_PCT`), but a within-spread wet/hot lot shares
   bin air. `market-system.ts` Night pass uses the pre-shrink resident
   moistures to compute each lot's `spreadPct`; `binMixingSpoilageShare`
   returns `min(0.25, (spread−2)×0.04)` and `coStoredContagionUplift` gives
   clean mates `0.25 × peak` (capped 25 points). Moving the wet lot out
   (`manage_storage action=move`) breaks the coupling and costs
   `CO_STORAGE_ISOLATION_COST_CENTS = 500` once per lot/day.
2. **Next-season rotation on the same field.** `rotationPathogenPressure`
   groups `corn` and `corn_early` under `corn_row_crop`, so a corn→corn or
   corn→corn_early sequence gets inoculum pressure; `continuousCornYieldFactor`
   takes 5/10/15% at 2/3/4+ consecutive seasons; `soilMemoryYieldFactor`
   carries weed seedbank, herbicide carryover, phosphorus stratification and
   erosion; `weedSeedbank` accrues nightly when a corn stand is unweeded and
   survives rollover; `rotationWeedPressure` adds a `0.08` corn row-crop term.
3. **Shared crew/machines.** `plant_field`/`spray_field`/`harvest_field` bind
   an operator and machine; a combine/plant breakdown (`readyTick`,
   `outOfService`) blocks other fields via `scheduler/capacity`, and shared
   crew skill/fatigue/low-morale propagates through `labor.ts` and
   `task-assignments.ts` (no corn-exclusive machine pool).
4. **Neighbour exposure.** A labelled spray on corn can drift to a sensitive
   neighbour via `applySprayDriftComplaints` / `driftDepositionFactor`; the
   complaint and cash charge persist in compliance/violations.
5. **Buyer standing / market share.** Missed delivery windows and quality
   failures settle through `applyDeliveryWindowMisses` and
   `applyReputationTermsToSettlement`; buyer standing is shared by subsequent
   harvest sales. A refused sample lot remains in inventory until disposed/sold.

## Corn-specific gaps

- No live neighbour-field disease vector exists in `PEST_PROFILES`; the corn
  rootworm and gray leaf spot pressures are field-local (inoculum from that
  field's own history). This is a documented design limit, not a missing caller.
- The unharvested carryover fitness factor cannot propagate for corn because
  `UNHARVESTED_HISTORY_MARKERS` omits corn (F1). The generic rotation history
  consequence only exists if a harvest row is eventually written.
- `weedSeedbank` does cross the year boundary (agronomy runs on every field even
  when unmanaged), so the propagation seam itself is live.

## Evidence caveat

All propagation magnitudes are source-derived and several are provisional
(`confidence: low`/`estimate`). None was tested by a dispatcher probe.
