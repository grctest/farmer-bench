# Stage 3 — Best and worst conditions

**Verdict: Partially functional.** Dry/cool/aerated grain and wet/warm/dirty grain are distinguished by persisted multipliers, and moisture/temperature/prep are observed before storage. However, bin identity does not govern heating risk, the sample-grade mycotoxin gate is not applied at every sale outlet, and the bin-prep freshness is not published in the storage observation.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_storage` exposes `estimate`, `prep_bin`, `aerate`, `dry_batch`, `enter_bin`; `get_storage_status` risk view (`tools/registry/observability.ts:128-179`, `grainTemperatureC` now ignored). |
| Reachable | Pass | Profiles loaded from `context.catalog.grainHandling`; fallbacks labelled `user_supplied_provisional`. |
| Executed | Pass | `estimateStorage` computes `safe = moistureSafe && fitsStorage` (`tools/registry/storage.ts:945-946`); Night shrink calls `grainNightShrinkLoss` (`market-system.ts:326`). |
| Effective | Partial | Prep, mixing and wetness change persisted bushels/grade; heating only emits a notice (GB-04). |
| Observable + recoverable | Partial | `get_storage_status` publishes moisture/temperature-derived risk; `grainStorageView` omits prep freshness and heating (GB-11). |
| Settled + durable | Pass | Shrink ledger posting and grade persisted on lots (`market-system.ts:351-372`, `:384-405`). |
| Repeatable + economical | Partial | Same inputs give same multiplier; no runtime profitability proof. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `safeStorageMoisture` is live | source-verified | `engine/drying.ts#safeStorageMoisture` :68-75; used at `tools/registry/storage.ts:945` (estimate only) | Confirmed (advisory gate, not a `store_grain` gate) |
| `aerationEquilibriumMoisturePct` read from persisted/weather state | source-verified | `engine/drying.ts#aerationEquilibriumMoisturePct` :515-530; `engine/storage-logistics.ts#storageAirForDay` :110-140; `storage.ts:603` | Confirmed; caller air args ignored |
| `binPrepSpoilageMultiplier` changes persisted bushels | source-verified | `engine/storage-logistics.ts#binPrepSpoilageMultiplier` :173-210; `engine/market-system.ts:306-307` | Confirmed |
| `binMixingSpoilageShare` changes bushels | source-verified | `engine/storage-logistics.ts#binMixingSpoilageShare` :595-601; `engine/drying.ts#grainNightShrinkLoss` :240-245 | Confirmed |
| `siloHeatingRisk` changes persisted bushels/grade | source-verified | `engine/market-system.ts:333-350` (notice only); `engine/storage-logistics.ts#siloHeatingLossBu` :527-534 (no caller) | **Not effective** (GB-04) |
| `buildObservation` publishes moisture, temperature, prep status and next tool before commit | source-verified | `engine/observe-views.ts#grainStorageView` :282-330; `engine/observe.ts#buildObservation` :1669; `tools/registry/observability.ts:160-177` | Partial: moisture/risk yes; prep freshness and heating not in storage slice |
| Mycotoxin ≥50 pushes lot to sample grade at every sale | source-verified | `engine/drying.ts#mycotoxinRiskIndex` :565-585, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` :562; `tools/registry/markets-tool-sell-spot.ts:381-393`; `tools/registry/logistics.ts:1163-1184`; `engine/market-system.ts#settleLimitOrdersNight` :1175-1186 | Partial: bypassed by Night limit fills (GB-05) |

## Full trace

- **Public tool/action + exact schema.** `manage_storage action=estimate` keys `bushels`, `moisturePct`, `cropId`, `maxMoisturePct`, `temperatureC`; `action=aerate` keys `lotId`, `airflowHours`, `exchangeRatePerHour` (caller air-temperature/humidity keys are emitted in `ignoredArgs`); `get_storage_status` read-only, `lotId` optional, `grainTemperatureC` ignored.
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380`), `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`); generated closed schemas from `tools/input-schema-fallbacks.json` per tool name.
- **Handler.** `estimateStorage` (`tools/registry/storage.ts:792-1010`); `aerateStorage` (`:597-645`); `prepBin` (`:225-359`); `enterBin` (`:361-375`); `get_storage_status` (`tools/registry/observability.ts:133-178`).
- **Engine mutation.** `aerateGrainLot` (`engine/drying.ts#aerateGrainLot` :892-1009) writes moisture, grade, quantity and fan-cost ledger; `withAerationMetadata` (`engine/storage-logistics.ts:33-54`) persists equilibrium target and day. `grainNightShrinkLoss` (`engine/drying.ts:236-304`) applies prep multiplier, mixing share and root conversions to nightly loss.
- **Scheduler/Night caller.** `createMarketSystem` (`engine/market-system.ts#createMarketSystem` :129-620) runs at the `markets` slot (`engine/tick.ts#CANONICAL_SYSTEM_ORDER` :37); Night branch `:254-500` computes prep multiplier, spread, shrink, grade aging and notices.
- **Persisted state + invariants.** `StructureState.lastBinPrepYearIndex`/`lastBinPrepDay`/`binBaited` (`engine/state/storage-state.ts:21-23`); lot `moisturePct`, `wetHoldingHours`, `aerationEquilibriumTargetPct`, `grainTemperatureC` (`storage-state.ts:38-47`, `storage-logistics.ts:12-27`). `assertBinPrepRecord` (`engine/state/invariants.ts:342-366`) and `assertStorageAssignments` (`:371-440`) validate bounds and occupancy.
- **Observation/alert.** `get_storage_status` publishes `mycotoxinRiskIndex`, `siloHeatingRisk`, `sampleGradeSuspected`, `nextDaySpoilagePct` from seeded weather (`observability.ts:143-175`); Night notices `SILO_HEATING`, `WET_HOLDING_LIMIT`, `WET_HOLDING_SPOILAGE` (`market-system.ts:242-249`, `:342-349`, `:484-497`).
- **Ledger/NAV settlement.** Night shrink posts `storage` debit / `inventory` credit (`market-system.ts:384-405`); aeration posts `utilities`/`cash` (`engine/drying.ts:945-953`); grade haircut flows into `sell_spot` effective grade (`markets-tool-sell-spot.ts:391-393`).

## Findings

- **GB-04 (High)** — silo heating is advisory-only in bushel terms.
- **GB-05 (High)** — sample-grade gate not universal.
- **GB-11 (Low)** — prep freshness/heating absent from `grainStorageView`.

Historical note: BS-10 (caller temperature override in `get_storage_status`) is **closed** in current source — `observability.ts:168-171` reports `grainTemperatureC` in `ignoredArgs` and computes risk from seeded `dailyWeather` (`:146-151`).
