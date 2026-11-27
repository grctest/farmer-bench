# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

Checks the 8–10% safe band, bin prep/baiting, mixing spread, and whether Night spoilage visibly lowers the eventual canola sale price.

## Persona question

Does dry, cool, prepped, aerated canola keep value while a damp warm bin self-heats, rots and grades down — and is there a bin-entry safety gate?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Safe 8–10% / ideal 8–9% from canola profile | source-verified | `grain-handling.json:145,152`; `drying.ts#safeStorageMoisture:68`; `storage.ts:945` | Pass |
| Bin prep fresh 180 days, multipliers 0.6/0.45/1.0 | source-verified | `storage-logistics.ts#BIN_PREP_FRESH_DAYS:148`, `#BIN_PREP_MULTIPLIER_PREPPED:150`, `#BIN_PREP_MULTIPLIER_BAITED:152`, `#UNPREPPED:154`, `#binPrepSpoilageMultiplier:173` | Pass |
| Mixing >2 moisture points spreads damage | source-verified | `storage-logistics.ts#BIN_MOISTURE_SPREAD_LIMIT_PCT:547`, `#binMixingDecision:562`, `#binMixingSpoilageShare:595`; `storage.ts:1229` | Pass |
| Night rot: wet clocks, shrink, silo heating, grade aging | source-verified | `market-system.ts:233,326,336,355-366`; `drying.ts#grainNightShrinkLoss:236`, `#mycotoxinRiskIndex:565`; `storage-logistics.ts#advanceWetHoldingClocks:263`, `#siloHeatingRisk:441`, `#binSpoilageLossBu:623`; `crop-quality.ts#grainGradeAfterStorageDays:900` | Pass |
| Self-heating above ~20% moisture / 20 °C for >24 h | source-verified | `storage-logistics.ts#siloHeatingRisk:455` (`>20 && >20 && hours>24`); Night uses provisional warm temp 25 °C (`market-system.ts:273,336`) | Pass |
| Drying dry-matter-conserving and batch/fuel planned | source-verified | `drying.ts#estimateDrying:79`, `#planDryerBatch:470`, `#dryGrainLot:335`, `#aerationEquilibriumMoisturePct:515`; `storage.ts:416,434,1031` | Pass |
| Spoilage feeds sale price through `settledLotPriceCents` | source-verified | Night revalues lot `valueCents` (`market-system.ts:351-372`) and `grade`; `settledLotPriceCents` caps payable by graded quote | Pass |
| Bin-entry safety gate exists | source-verified | `drying.ts#binEntryAllowed:740`; `bin-entry.ts:77`; `registry/operations.ts:476` | Pass |
| Small-seed self-heating note is a real accelerated rot path | source-verified | `grain-handling.json:157` note; generic `siloHeatingRisk` + Night shrink apply to oilseed lots (`market-system.ts:294-372`) | Pass (generic, not crop-specific) |
| `siloHeatingLossBu` live caller | source-verified | `storage-logistics.ts#siloHeatingLossBu:527` only re-exported (`public/engine.ts:824`) | Partial (CAN-15) |

## Full trace

- **Public tool/action + schema:** `manage_storage action=store|prep|bin_entry|dry_batch|aerate|transfer`, `bin_entry`, `sell_spot`, `get_storage_status`, `get_grain_storage_risk`, `get_field_status`. Schema keys include `lotId`, `structureId`, `targetMoisturePct`, `moisturePct`, `grainTemperatureC`, `hours`, `baited`, `cleanoutHoursLogged`.
- **Registration/availability:** `registry/storage.ts:1018` (`manage_storage`), `registry/operations.ts:476` (`bin_entry`), `registry/logistics.ts`; `TOOL_BY_NAME` uniqueness.
- **Handler:** `manage_storage store` stamps `wetHoldingClockAtHarvest` (`storage.ts:1288-1293`) and checks capacity (`storage-logistics.ts#storageCapacityAvailable:229`); `dry_batch` calls `planDryerBatch`/`dryGrainLot` and regrades with `grainGradeAfterDrying`; `bin_entry` checks `binEntryAllowed`.
- **Engine mutation:** Night `market-system` advances wet clocks, computes `prepMultiplier`, `spreadPct`, `grainNightShrinkLoss`, reduces `quantity`/`valueCents`, regrades with `grainGradeAfterAging`/`settlementGradeAfterStorage`, and posts shrink ledger (`:384-405`); `agronomy.ts:1365` calls `advanceStoredCropQuality`.
- **Scheduler/Night caller:** `createMarketSystem` in `systems.ts:198` runs every tick with Night branch; `createAgronomySystem` ages stored quality.
- **Persisted state + invariants:** lot `quantity` (integer), `valueCents`, `moisturePct`, `storageStructureId`, `wetHoldingHours/LimitHours`, `storageQuality`; `state/invariants.ts:370-420` validates wet clocks and storage compatibility; `state/invariants.ts:807` unique lot ids.
- **Observation/alert:** `get_grain_storage_risk` projects `mycotoxinRiskIndex`, `siloHeatingRisk`, `sampleGradeSuspected`, `nextDaySpoilagePct` (`drying.ts#grainStorageRiskReadout:673`); Night notices `WET_HOLDING_LIMIT` (`market-system.ts:242-250`) and `SILO_HEATING` (`:342-349`).
- **Ledger/NAV settlement:** shrink debits `storage`, credits `inventory` (`market-system.ts:387-403`); `scoreFarmRun:813` reads inventory value.
- **Exact symbols:** `grain-handling.json:138-158`; `drying.ts:68,79,236,335,441,470,515,565,740`; `storage-logistics.ts:148,173,263,441,547,562,595,623`; `market-system.ts:233,273,326,355,384`; `crop-quality.ts:889,900`; `storage.ts:416,1018,1031,1229,1288`; `bin-entry.ts:77`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Storage/drying/aeration/bin-entry tools registered. |
| Reachable | Pass | Capacity, prep and entry gates are ordinary purchases. |
| Executed | Pass | Night systems actually shrink and regrade lots. |
| Effective | Pass | Spoilage changes quantity, grade, value and sale price. |
| Observable/recoverable | Pass | Risk readout and specific nightly notices with enabling tools. |
| Settled/durable | Pass | Shrink ledger balanced; lot state persists. |
| Repeatable/economical | Pass | Each night repeats deterministically; guard paths fail safe. |

## Stage verdict

- Technical support: **Functional** (generic oilseed path; one unwired duplicate helper, CAN-15).
- Economic viability: **Not verifiable** — no stored-lot NAV counterfactual was run.
