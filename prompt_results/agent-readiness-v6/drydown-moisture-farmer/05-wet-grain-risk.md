# Stage 5 — Wet-grain risk (wet clocks, mycotoxin, silo heating, Night shrink, bin prep/mixing)

Verdict: **Fully functional** (risk mechanics are live), with one Low carry-over defect: aeration can re-wet above the safe ceiling without stamping a wet clock (F-08).

Audit context: seed not re-probed · `realism_v1` · canonical default opening · 365-day horizon · evidence class **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `get_storage_status` (observe, `'*'`) publishes per-lot wet-holding hours, mycotoxin index, silo heating, next-day spoilage, sample-grade suspicion; `manage_storage` actions `prep_bin`, `bait`, `bin_prep_status`, `enter_bin`, `move` (storage, `'M/A/E'`). | source-verified |
| Reachable | Pass | Wet clocks stamped at harvest via `wetHoldingClockAtHarvest` when a lot leaves the safe band; `prep_bin` requires an empty-ish bushel bin, cash and operator hours; `move` requires structure capacity. | source-verified |
| Executed | Pass | Market system advances wet clocks each phase (`market-system.ts:528`) and Night settles shrink/heating (`market-system.ts:602–769`); `createMarketSystem` runs `applyCoStoredRiskIndexesNight` (line 755). | source-verified |
| Effective | Pass | `mycotoxinRiskIndex` (coefficient 0.02, wetness over 14 %, warmth over 10 °C, DON floor, aeration equilibrium cap), `siloHeatingRisk`, `grainNightShrinkLoss` (wet-bin/open-air/bin-mix/root/lb-aware), bin-prep multipliers, co-storage contagion and isolation, `preSaleStorageRiskView` advisories. | source-verified |
| Observable/recoverable | Pass | `WET_HOLDING_LIMIT`, `SILO_HEATING` notices with realized loss and `enablingTool: manage_storage`; sample-grade suspicion threshold published; `get_storage_status` shows wet clock and risk; `move`/`dry_batch`/`aerate` are enabling tools. F-08 limits coverage for aeration-rewetted lots. | source-verified |
| Settled/durable | Pass | `postMarketRealizedLoss` books `storage`/`inventory` and `heating`/`inventory` once per night with day-keyed notices; lot quantity/value shrink and `storageLossPct` persisted; `assertStateInvariants` validates clocks and storage assignments. | source-verified |
| Repeatable/economical | Pass (mechanical) | Each Night settles at most one accumulation; `clearWetClockIfDry` prevents repeat wet pricing once dry; guard paths fail closed. Persona economics not established. | source-verified |

## Complete trace

- **Public tool/action + schema.** `get_storage_status` (read-only, `'*'`); `manage_storage{action:'prep_bin'|'bait'|'bin_prep_status'|'enter_bin'|'move'}`; `store_grain` for intake. Caller `grainTemperatureC` is ignored and echoed.
- **Registration/availability.** `storage.ts#storageToolEntries` (orders 25/26), `observability.ts#getStorageStatus` (1.4), phase gates as above.
- **Handler.** `prepBin` stamps `lastBinPrepYearIndex`/`lastBinPrepDay`/`binBaited` and posts `BIN_PREP_COST_CENTS`; `bait` routes to `storage-logistics.ts#baitStoragePests`; `enterBin` → `performBinEntry` with `storageAirForDay`; `moveStorageLot` → `transferGrainLot` + `clearCoStorageStamps` + one-time `CO_STORAGE_ISOLATION_COST_CENTS` when moving a heating mate.
- **Engine mutation.** `storage-logistics.ts#advanceWetHoldingClocks` (per-phase elapsed hours, `WET_HOLDING_LIMIT` notices), `#siloHeatingRisk`, `#storageCapacityAvailable`, `#binMixingSpoilageShare`, `#storagePestNightGrowth`/`#advanceStoragePestsNight`, `#baitStoragePests`; `drying.ts#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#MYCOTOXIN_RISK_COEFFICIENT`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `#CO_STORAGE_CONTAGION_SHARE`, `#CO_STORAGE_ISOLATION_COST_CENTS`, `#applyCoStoredRiskIndexesNight`, `#ownMycotoxinRiskIndexForCoStorage`, `#coStoredMycotoxinRisk`, `#effectiveGradeForLot`; `market-system.ts#createMarketSystem`, `#postMarketRealizedLoss`.
- **Scheduler/Night caller.** `createMarketSystem` runs every phase; wet clocks advance every phase (line 528); night branch (line 549+) prices shrink once, stamps co-storage mate indexes (line 755), posts losses (756–769).
- **Persisted state/invariants.** Lot `wetHoldingHours`/`wetHoldingLimitHours`, `grainTemperatureC`, `donRiskPct`, `coStoredMateRiskIndexes`, `storageQuality`; structure prep/pest stamps; `assertStorageAssignments` (paired clocks, `unit==='bu'`, dry lots cannot keep a clock).
- **Observation/alert.** `get_storage_status` risk block, `preSaleStorageRiskView`, `WET_HOLDING_LIMIT`/`SILO_HEATING`/`STORAGE_PEST` notices with enabling tools.
- **Ledger/NAV settlement.** Night `storage`/`inventory` and `heating`/`inventory` postings; bin prep/bait/isolation postings; NAV inventory bucket reduced by shrink via lower `lot.valueCents`.
- **Exact source symbols.** `storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk`, `#storageCapacityAvailable`, `#binPrepSpoilageMultiplier`, `#binMixingSpreadPct`, `#storagePestBuyerGate`; `drying.ts#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#mycotoxinRiskContextForLot`, `#applyCoStoredRiskIndexesNight`, `#coStoredContagionUplift`, `#effectiveGradeForLot`; `market-system.ts#createMarketSystem`, `#postMarketRealizedLoss`; `observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C`.

## Staged vs stored lots

- Staged (unstored) bushel lots with a recorded moisture take `openAirExposureLossBu`; stored wet lots take `wetBinSpoilageBu` with prep multiplier; co-located lots add a moisture-spread share. Root weight units use the unit-aware bin helper. Oilseed lb lots normalize to bushels and convert the loss back.
- A dried lot is not billed elevator drying again at `settle_elevator` (`logistics.ts:1643–1663` credits `dryingFeePaidCents`); the spot-outlet parity gap is F-02.
