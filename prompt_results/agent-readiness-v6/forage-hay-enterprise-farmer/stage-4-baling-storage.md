# Stage 4 — Baling and storage

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

## Scope

`manage_forage action=schedule operation=bale_forage`; verify maturity/salvage
gates, storage cost, quantity/value, provenance lot plus ordinary `hay`
inventory lot, unique IDs, and Night spoilage synchronization.

## Trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `manage_forage action=schedule operation=bale_forage` (same single entry); `storageId` defaults to `barn` and must be one of `FORAGE_STORAGE`. | source-verified |
| Reachable | Handler requires a non-baled windrow, matching `cutAcres` when `acres` is passed, and a matching `cropId`. Activation binds a baler (`baler_hay_equipment` capability `bale_forage`; `bale_forage` is not crop-scoped, so no header/scope gate applies). | source-verified |
| Executed | Completion → `applyFieldOperationCompletion` → `applyForageWorkOrderCompletion` → `baleForage`. Gates: `WET_BALING_COMBUSTION_RISK` at moisture ≥ 22 %, `PREREQUISITE` when not `ready` and not salvageable, `RECORD_CAP_EXCEEDED` at 24 live lots, `STORAGE_FULL` when no storage has headroom for the bale, `NO_FORAGE_STAND` on non-positive quantity. Salvage allows baling a non-ready windrow when `rainHits ≥ 2` or `qualityPct ≤ 60`. | source-verified |
| Effective | Quantity `floor(acresToHectares(cutAcres) × cutYieldKgHa × 0.85 × windrowQualityFactor × (salvage ? 0.7 : 1))`. Value `max(6, round(18 × windrowQualityFactor × moistureFactor(1 | 0.75) × salvage(0.5 | 1) × foragePriceFactor(daysDelayed, rainedOn)))`; `forageBaleQualityFactor` (0.75..1 from machine condition and completed fraction) and the baler calibration penalty settle quality before both value and yield. `combustionRiskPct` is state-derived from moisture above the safe band, capped 100. Storage cost `round(quantityKg × storage.costCentsPerKg)` posts as a `storage`/`cash` debit. | source-verified |
| Dual mint | `baleForage` mints a provenance `ForageLotRecord` (`FORAGE-L-FORAGE-<year>-<day>-<seq>`) and one ordinary inventory lot `L-FORAGE-<year>-<day>-<seq>` with `productId: 'hay'`, `unit: 'kg'`, `storageQuality` (cropId, moisture, storageId, storageLossPct, nightlySpoilageOwned, stored year/day, …) and, for alfalfa stands, a harvest grade. The `forage` inventory lot is what ration paths consume, so no second feed ledger exists. The sequence is persisted in `forage.lotSequence` and `withForage` preserves it across pruning. | source-verified |
| Failure/recovery | A failed bale emits a structured `FORAGE_BALE_BLOCKED` notice (`blockedOrderId`, `blockedCode`, `resumable: true`, `enablingTool`, optional `nextStorage`). In the scheduler the block notice triggers `requeueBlockedWorkOrder` (status `queued`, machine/operator cleared, `pausedReason: 'forage_bale_blocked'`) and `reverseWorkOrderCosts`, leaving the windrow intact for a later `activate_work_order`. | source-verified |
| Night spoilage | `advanceForageNight` applies monthly spoilage (barn 0.5 %, field 4 %, bag 1.5 %, bunker 2.5 %; wet > 22 % ×1.6) and a seeded spontaneous-combustion draw (`forage.combustion` stream) up to 20 %/night. Both branches call `consumeInventoryQuantity` and post the matching `losses`/`inventory` ledger entry (F23-A is fixed in this source). Depleted lots are pruned. | source-verified |
| Observable | `forageAlerts`: `forage:combustion:<lotId>` (high) and `forage:aging:<lotId>` after 120 stored days or `heatingRisk`. `status.lots` exposes crop, storage, quantity, moisture, quality, combustionRiskPct and testedRfv; `bands.storage` exposes capacity/occupancy/headroom. | source-verified |
| Invariants/NAV | `assertForageState` enforces unique field/lot/test ids, one-to-one inventory linkage (`forage lot must be backed by an inventory row`), 1 kg unit, per-storage capacity, and bounded moisture/quality. Stored hay enters NAV once through `state.inventory` (counted in the scoring inventory bucket, not the `forage` seam). | source-verified |

### Storage capacity arithmetic (source-derived, not runtime-probed)

Barn 60,000 kg, field stack 25,000 kg, bag 35,000 kg, bunker 80,000 kg. A
mature 40-acre alfalfa cut at the 6,000 kg/ha band, 0.85 settling factor and
0.92 quality yields roughly 76,000 kg, which fits only the bunker (or requires
mowing a smaller acreage, since baling must cover the whole mowed area). An
autumn partial-GDD cut is much smaller and fits barn. This is derived from
`baleForage`'s arithmetic, not an executed run.

## Defects found in this stage

- **F-08 (Low, doc drift)** — the `crops.md` forage paragraph states the
  combustion risk begins "above the catalog severe-moisture gate", while the
  source sets `combustionRiskPct` above the *safe* band (18 %) and refuses
  baling at/above the severe gate (22 %).
- Observation note: `drying` in `manage_forage status` is forecast through
  `dailyWeather(seed, day+offset)`, which is the source of **F-01** at the year
  boundary (see stage 1).

## Stage verdict

**Functional in source; runtime not re-probed.** Baling correctly gates,
prices, mints dual provenance/inventory lots, posts storage cost, blocks and
requeues on full storage, and synchronizes Night spoilage with the ledger.
