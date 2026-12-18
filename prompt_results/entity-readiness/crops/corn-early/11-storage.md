# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Resolves to corn's grain-handling profile | partial | `grainHandlingCropIdFor('corn_early') = 'corn'` used by `clearWetClockIfDry`, `mycotoxinRiskContextForLot`, `grainNightShrinkLoss` base and aeration (`src/farmbench/engine/drying.ts:424-426, 442-456, 1272-1292`); `marketCrop` used for test weight (`crop-quality.ts:2754-2805`). `grainMoistureBandsForCrop` does **not** alias (`crop-quality.ts:2643-2660`), so crop-zone harvest never stamps zoned grain storage quality and the guide reports 15.5%/null. See CE-08 |
| Safe storage 13-15%, 56 lb/bu, 22% severe, 1.3-1.4 shrink, 4-8 drying | pass | `src/farmbench/catalog/data/grain-handling.json` corn profile; severe gate via `assertLotSaleable` alias (`elevator.ts:472-504`); shrink and drying via `settle_elevator` (`logistics.ts:1636-1681`) |
| Bin prep multipliers 0.6 / 0.45 / 1.0 | pass | `BIN_PREP_MULTIPLIER_PREPPED/BAITED/UNPREPPED` (`storage-logistics.ts:340-344`), applied by `binPrepSpoilageMultiplier` in the Night shrink (`market-system.ts:622-632`) |
| Mixing only within 2 moisture points | pass | `BIN_MOISTURE_SPREAD_LIMIT_PCT = 2`, `binMixingSpoilageShare` up to 0.25 (`storage-logistics.ts:1153, 1217-1222`); `binMixingDecision` exposed by `manage_storage` (`tools/registry/storage.ts:2680`) |
| Aeration to equilibrium | pass | `aerationEquilibriumMoisturePct` (`drying.ts:1191`) used by storage tool (`:2184`) and status (`observability.ts:267`); `withAerationMetadata` persists the target |
| Wet holding clock counts down at harvest and Night | pass | `withWetHoldingClockAtHarvest` stamped from the inherited profile (`crop-completion-harvest.ts:1603-1618`); `advanceWetHoldingClocks` at Night (`market-system.ts:528`); limit notices |
| `grainNightShrinkLoss` and `binSpoilageLossBu` remove bushels | pass | Night map at `market-system.ts:602-747`; `grainNightShrinkLoss` (`drying.ts:726-757`); `binSpoilageLossBu` via the shrink base (`drying.ts:640-718`) |
| `siloHeatingRisk` above ~20% / 20 C / 24 h (grain path) | pass | `SILO_HEATING_GRAIN_THRESHOLDS = {20, 20, 24}` (`storage-logistics.ts:1017-1022`); called at `market-system.ts:654-682` and a real one-night bushel loss is booked |
| `mycotoxinRiskIndex` near 50 -> sample grade | pass | `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`; `effectiveGradeForLot` (`drying.ts:1382`) used at spot/elevator/direct; `settlementGradeCapForLot` (`crop-quality.ts:2693-2730`) |
| `advanceStoredCropQuality` and `grainGradeAfterStorageDays` run at Night | pass | `advanceStoredCropQuality` from agronomy Night (`agronomy.ts:2196`); `grainGradeAfterStorageDays` from `ageStoredGrainGradesNight` (`market-system.ts:215-250, 750`) |
| Spoilage reaches the sale price | pass | one persisted lot quality read by `settledLotPriceCents` through `effectiveGradeForLot` and `lotQualityPricingInputs` (`market-sale-paths.ts:185-232, 476-720`) |
| 4-8 c/bu/pt drying and 1.3-1.4 c/bu/pt shrink from inherited profile | pass | `settle_elevator` profile alias and `elevatorDryingFeeCents` / `elevatorScaleShrink` (`logistics.ts:1636-1681`); drying at `dry_batch` is dry-matter conserving (`estimateDrying` output `qty × (100 − m)/(100 − target)`, `drying.ts:460-509`) |
| Bin-entry safety gate exists | pass | `binEntryAllowed` confined-space procedure (`drying.ts`), human entry only - it does not gate intake (`machinery-labor.md` states the separation) |
| Dry lot cannot keep a wet clock (invariant) | partial | `assertStorageAssignments` looks up the profile by `candidate.crop_id === lot.productId` with no alias (`src/farmbench/engine/state/invariants.ts:847-864`), so a corn_early lot is exempt from this check. See CE-08 |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `manage_storage` (`store_grain`, `dry_batch`, `aerate`, `prep_bin`, `bin_mixing`), `haul_load`, `settle_elevator` | bounded arguments | source-verified |
| Availability predicate | `M/A/E` for storage actions | standard | source-verified |
| Handler | `storageToolEntries`, `logisticsToolEntries` | capacity, safe-moisture, dryer plan | source-verified |
| Engine mutation | `transferGrainLot`, `dryGrainLot`, `applyAeration`, wet clock advance, Night shrink | lot record moves in one place | source-verified |
| Scheduler/Night | `createMarketSystem` Night shrink/heating/co-storage; agronomy Night `advanceStoredCropQuality` | runs every Night | source-verified |
| Persisted state/invariants | `storageQuality`, `wetHoldingHours/Limit`, `grainTemperatureC`, `aerationEquilibriumTargetPct`, `coStoredMateRiskIndexes` | validated by `assertStorageAssignments` (with the CE-08 gap) |
| Observation | `get_storage_status` (grain temperature basis, intake rules), saleable-lot drawer | labelled provisional where assumed |
| Ledger/NAV | storage loss postings, drying fuel/fee, inventory value | balanced |
| Repeat path | bin-to-bin transfer keeps the record; second season | idempotent |

## Findings

- **CE-08 (Medium)** - profile alias missing in `grainMoistureBandsForCrop` and the storage invariant.
- Storage mechanics otherwise resolve corn's profile and reach the sale price; magnitudes remain provisional by catalog provenance.

## Verdict

**Fully functional** (technical support) for the storage-to-price loop, with the CE-08 alias gap as the entity-specific defect.
