# Gate 4 — Propagating

**Verdict: Partially functional** (source-verified).

Winter-wheat outcomes propagate through the real shared callers — rotation
successor, shared combine/crew, bins, straw buyer and neighbour drift — but the
carry-over marker that should propagate an *unharvested* wheat stand into the
next crop is missing (F6), and the DON signal that should propagate to storage
and outlets is lost on the whole-field path (F3).

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `harvest_field`, `plant_field` (successor), `manage_storage`, `sell_spot`/`sell_direct`, `spray_field`; read side `get_field_status`, `get_inventory`. |
| Registration / availability predicate | Standard registry phase predicates; planting successor is field-stage gated (stand must clear/fail), shared machines must be free. |
| Handler | `createHarvestWorkOrder`, `createPlantingWorkOrder`, `createSprayWorkOrder`, `storageToolEntries`, market sale handlers. |
| Engine mutation | `applyHarvestCompletion` appends a `fieldHistory` row and field residue (`residueKgHa` / `recoveredStrawKg`); `rotationPathogenPressure` reads the history; `withFieldHistory` / `mergeFieldZoneHistoriesToField` fold the row. |
| Scheduler / Night caller | `createSchedulerSystem` (work orders), `createMarketSystem` (stored-lot ageing), agronomy Night pass. |
| Persisted state | `field.fieldHistory`, `field.residueKgHa`, `state.inventory` (shared bin occupancy), `state.structures` condition, `state.machinery.machines` condition/engine hours, `state.ledger.postings`. |
| Observation / alert | `get_field_status` rotation/field history; `get_storage_status` bin heating alert; no unharvested wheat carry-over alert (F6). |
| Recovery action | `terminate_crop` / replant; `manage_storage` aeration; `repair_machine`; successor rotation choice. |
| Buyer / disposal gate | Shared elevator (`ELEVATOR_DAILY_BU_CAP` 5,000 bu/day), common buyer standing, shared `settledLotPriceCents`; straw is a separate `straw-bedding` inventory product consumed by bedding/feed paths. |
| Ledger / NAV settlement | Harvest ledger posts machine wear/repair and crop revenue; storage occupancy is shared; `computeNav` carries residue/soil quality buckets (environmental quality). |
| Exact source symbols | `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#ROTATION_INTERVAL_YEARS`, `#rotationPathogenPressure`; `engine/field-history.ts#withFieldHistory`, `#rotationAcceptance`, `#UNHARVESTED_HISTORY_MARKERS`; `engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#postHarvestLedger`; `engine/harvest.ts#combineLossFromSettings`, `#rockIngestionOutcome`; `engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`; `engine/crop-interventions.ts#applySprayDriftComplaints` (neighbour drift); `engine/market-sale-paths.ts#settledLotPriceCents`. |
| Evidence class | source-verified. |

## Propagation channels (source-verified)

1. **Rotation successor** — on harvest, `applyHarvestCompletion` writes a
   yielded `fieldHistory` row for `winter_wheat`. `ROTATION_PATHOGEN_HOST_GROUPS`
   places `winter_wheat` in `sorghum_small_grain` together with `barley`,
   `oats`, `rye` and `sorghum`. A following small grain (or sorghum) therefore
   inherits `rotationPathogenPressure`; a following `corn` does not (corn is
   `corn_row_crop`). `ROTATION_INTERVAL_YEARS.winter_wheat = 1`.
2. **Stubble / residue** — `applyHarvestFieldChanges` writes `residueKgHa` and
   removes `recoveredStrawKg` from the residue pool, so a later `bale_straw`
   work order only recovers what remains on the field.
3. **Straw buyer channel** — `postHarvestLedger` mints a separate
   `straw-bedding` lot with `valueCents = recoveredStrawKg * 12` and no grain
   value; the lot is independent of the grain lot (no double count).
4. **Shared machinery / crew** — harvest books machine wear and downtime
   (`applyHarvestDowntime`, `rockIngestionOutcome`, `combineLossFromSettings`),
   which persists on `state.machinery.machines` and feeds `readyTick` /
   `outOfService` for later field work.
5. **Shared bin** — `store_grain` writes `storageStructureId`; `binMixingSpoilageShare`,
   `siloHeatingRisk` and `advanceStoragePestsNight` propagate wet-lot risk to
   co-stored mates (`CO_STORAGE_CONTAGION_SHARE`).
6. **Neighbour drift** — a spray missed drift guard charges downwind exposed
   neighbours via `applySprayDriftComplaints` using `driftSetbackDistanceM` /
   `driftDepositionFactor`.
7. **Shared buyer** — `settledLotPriceCents` reads `getBuyerStanding`; a
   missed delivery window charges `DELIVERY_MISS_PENALTY_CENTS_PER_BU` (8 c/bu)
   and can suspend a buyer.

## Gaps

- **F6 — no unharvested carry-over**: a winter wheat stand abandoned without
  harvest does not enter `UNHARVESTED_HISTORY_MARKERS` (`pumpkin` and `dry_bean`
  only), so `withUnharvestedCarryoverMarker` is a no-op and a following crop
  sees no carry-over fitness penalty. The normal year-0 stand is in the ground at
  Day 365, so the marker needs a harvest-window-close writer rather than a
  Day-365 write.
- **F3 — DON propagation incomplete on the whole-field path**: the lot lacks
  `donRiskPct`, so the mycotoxin/refusal limb does not reach storage or the
  outlets for a whole-field harvest.

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730-day horizon; evidence class source-verified._
