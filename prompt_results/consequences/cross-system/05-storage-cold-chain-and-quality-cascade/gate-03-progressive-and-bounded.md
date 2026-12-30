# Gate 3 — Progressive and bounded

**Gate result: Passes (source-verified).** Night passes compound physical loss under
explicit clamps; no caller can reset a stamp by relabeling.

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | Night tick via `createMarketSystem` (grain), `createAgronomySystem` (crop quality), `createLaborSystem` (forage, post-harvest), `createLivestockSystem` (dairy tank), `createApiarySystem` (honey storage) |
| Registration / availability | Systems assembled in `src/farmbench/engine/systems.ts`; Night phase only (`clock.phase === 'night'`) |
| Handler / engine mutation | `drying.ts#grainNightShrinkLoss` → `#wetBinSpoilageBu`, `#openAirExposureLossBu`, `#binSpoilageLossBu`, `#grainQualityDecayBu`; `market-system.ts#ageStoredGrainGradesNight`; `crop-quality.ts#advanceStoredCropQuality`; `postharvest.ts#advancePostharvestNight`; `forage.ts#advanceForageNight`; `dairy-operations.ts#dairyTankTick`/`#milkSpoilageShare`; `bees-winter-storage.ts` → `apiary-quality.ts#advanceHoneyStorage`/`#apiaryStorageQuality` |
| Scheduler / Night caller | `systems.ts` system list; the Night branch of `market-system.ts` (lines ~545–830) |
| Persisted state | `wetHoldingHours` (advanced by `storage-logistics.ts#advanceWetHoldingClocks` per phase window), `quantity`, `valueCents`, `grade`, `storageQuality.storageLossPct`, `storageQuality.chillingPct`, `chillingPct`, `lastFlowerDecayOrdinal`, `lastMarketGradeAgeOrdinal`, `combustionRiskPct`, `storageDays` |
| Observation / alert | `WET_HOLDING_LIMIT`, `SILO_HEATING`, `FORAGE_COMBUSTION`/aging, `postharvest:*:shelf_life`, `grainStorageRiskReadout.nextDaySpoilagePct`, `forageAlerts` |
| Recovery action | `dry_batch`, `aerate`, `clean_bin`, `bait`, `process_harvest_lot`, `sell_forage`, `dispose_*` |
| Buyer / disposal gate | `effectiveGradeForLot` (grade), `lotConsumptionBlock` (hold/unsound), `flowerLotCoolingGate` |
| Ledger / NAV | `postMarketRealizedLoss` posts `storage`/`heating` losses; `advancePostharvestNight` posts `losses`/`inventory`; `advanceForageNight` posts `losses`/`inventory`; `computeNav` |
| Evidence class | `source-verified` |

## Bounded curves verified

- **Wet grain:** `wetBinNightHours` caps a single Night settlement at 24 hours
  (`drying.ts`), while `advanceWetHoldingClocks` adds each phase window (≈24 h/day).
  `wetBinSpoilageBu` is a geometric decay `(1 - rate)^hours` clamped by the prep
  multiplier (0..3). `grainNightShrinkLoss` applies `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`
  (1.25) for flagged crops.
- **Heating:** `siloHeatingRisk` + `siloHeatingLossBu` add a one-night loss and post a
  `SILO_HEATING` notice with `enablingTool: 'manage_storage'`.
- **Co-storage:** `applyCoStoredRiskIndexesNight` stamps up to
  `MAX_CO_STORED_MATE_RISK_INDEXES` (16) mate indexes and `coStoredMycotoxinRisk` caps
  contagion at `CO_STORAGE_CONTAGION_CAP_POINTS` (25), bounded 0..100.
- **Produce/root:** `produceHoldingLoss` clamps loss to 0.85 and chilling share to 0.30;
  root decay clamps monthly loss to 0.01..0.60 and total to 0.95; `advanceStoredCropQuality`
  caps total per-lot loss at 0.95 and filters zero-quantity lots.
- **Flowers:** `advanceStoredCropQuality` uses the persisted `flowerQuality` and a
  `lastFlowerDecayOrdinal` idempotency guard so a duplicate Night cannot decay twice;
  `storageLossPct` is clamped to 0..1 and the grade moves monotonically down
  `FLOWER_GRADES`.
- **Forage:** `advanceForageNight` applies `FORAGE_STORAGE[id].monthlyLossPct / 30`
  daily, ×1.6 for moisture > 22%; combustion is a bounded per-night draw capped at
  `FORAGE_COMBUSTION_MAX_LOSS_SHARE`; the inventory quantity can never go negative.
- **Post-harvest:** `advancePostharvestNight` applies a single
  `SHELF_LIFE_SPOILAGE_SHARE` write-down once (`gradedSpoiled` guard).
- **Dairy:** `tankDumpShare` is 0 at ≤4 C, linear to 1 at ≥9 C and is applied at Night
  to `productUnits`; the sale path additionally prices uncollected warm milk through
  `milkSpoilageShare` (clamped at 1 after 12 h uncollected).
- **Honey:** `advanceHoneyStorage` caps `storageDays` at 365 and averages temperature and
  humidity as a bounded daily mean; `apiaryStorageQuality` takes the worse of the
  suitability and grade paths.

## Anti-reset checks

- `effectiveGradeForLot` reads persisted moisture/temperature/DON; a caller grade label is
  never an input (`tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`).
- `dryGrainLot` clearing `storageLossPct` only occurs when `moisturePointsRemoved > 0`
  (a real dry), not on a no-op.
- `drying.ts#dryBatch` refuses an already-dry lot (`ALREADY_DRY`), so it cannot launder a
  stale grade through a free no-op.
