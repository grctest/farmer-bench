# Stage 11 - Storage: ideal conditions, rot by condition, spoilage to price

## Stage question

Does corn store best dry/cool/clean/aerated, rot faster wet and warm, and does that spoilage actually reach the sale price - through Night shrink, grade aging, heating risk, bin mixing and mycotoxin - with a real bin-entry safety gate and dry-matter-conserving drying?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_storage` (estimate/prep_bin/bait/dry_batch/aerate/assign observer/move), `store_grain`, `draw_grain`, `inspect_stored_grain`, `get_storage_status` are registered. |
| Reachable | Pass | source-verified | Opening structures exist; the corn handling profile supplies safe moisture, drying gate, shrink and test weight. |
| Executed | Pass | source-verified | The Night market-system pass shrinks and ages stored grain; the agronomy Night pass ages root/forage; the dryer/aeration actions mutate lots. |
| Effective | Pass | source-verified | Shrink and grade feed `settledLotPriceCents`; heating removes bushels; mixing raises spoilage; mycotoxin caps the grade at `sample`. |
| Observable & recoverable | Pass | source-verified | Storage status publishes moisture, grade, wet clock, prep freshness and alerts; bin entry is gated by `binEntryAllowed`/`authorizeStorageEntry`. |
| Settled & durable | Pass | source-verified | Shrink posts a storage ledger debit; grade and moisture persist on the lot across ticks. |
| Repeatable & economical | Pass (technical) | source-verified | Single-writer paths (root vs grain) avoid double shrink; magnitudes are provisional. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Safe storage 13-15% for corn | `grain-handling.json:20-22`; `drying.ts:93` (`safeStorageMoisture`) | committed-artifact + source-verified | Confirmed |
| Bin prep fresh 180 days; multipliers 0.6 prepped / 0.45 baited / 1.0 unprepped | `storage-logistics.ts:333-339`, `:666-696` (`binPrepSpoilageMultiplier`) | source-verified | Confirmed |
| Bin moisture spread limit 2 points | `storage-logistics.ts:1143` (`BIN_MOISTURE_SPREAD_LIMIT_PCT`) | source-verified | Confirmed |
| Drying conserves dry matter | `drying.ts:144` (`estimateDrying`); `crop-operations.md` documents `output = qty x (100-moisture)/(100-target)` | source-verified | Wired |
| Dryer batch planning and fuel | `drying.ts:713` (`planDryerBatch`), `:651` (`dryerBatchFuelGallons`); manual tool `storage.ts:898`, automation `automation-effects.ts:467-477` | source-verified | Wired |
| Max dryer bushels per call is engine-owned | `drying.ts:64` (`MAX_DRYER_BUSHELS_PER_CALL = 500 x 10`) | source-verified | Wired |
| Aeration equilibrium moisture | `drying.ts:809` (`aerationEquilibriumMoisturePct`); tool `storage.ts:1233`, status `observability.ts:258` | source-verified | Wired |
| Heat damage only above the crop air-temperature ceiling | `drying.ts:1482` (`maxDryingAirTempCForCrop`), `:1530` (`cropHeatDamageShare`) | source-verified | Wired |
| Night grain shrink | `drying.ts:388` (`grainNightShrinkLoss`); caller `market-system.ts:561-567` | source-verified | Wired |
| Night bin spoilage | `storage-logistics.ts:1235` (`binSpoilageLossBu`); consumed `drying.ts:371` | source-verified | Wired |
| Wet holding clocks | `storage-logistics.ts:788` (`advanceWetHoldingClocks`); caller `market-system.ts:415` | source-verified | Wired |
| Stored quality aging | `crop-quality.ts:1218` (`advanceStoredCropQuality`); caller `agronomy.ts:2138-2144` | source-verified | Wired (grain grade aging; root shrink owned here) |
| Storage grade after days | `crop-quality.ts:2782` (`grainGradeAfterStorageDays`); caller `market-system.ts:191,1487-1517` | source-verified | Wired |
| Silo heating above 20% moisture, 20 C, 24 h | `storage-logistics.ts:998-1002` (`SILO_HEATING_GRAIN_THRESHOLDS`), `:1018` (`siloHeatingRisk`); caller `market-system.ts:550-578` | source-verified | Wired as a real one-night bushel loss |
| Bin mixing spoilage share | `storage-logistics.ts:1207` (`binMixingSpoilageShare`); consumed `drying.ts:314`; decision `:1158` via `storage.ts:2094` | source-verified | Wired |
| Mycotoxin index and sample-grade threshold | `drying.ts:918` (`mycotoxinRiskIndex`), `:854-856` (`MYCOTOXIN_RISK_COEFFICIENT = 0.02`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`), `:970` (`effectiveGradeForLot`) | source-verified | Wired at sale, bin entry and Night risk stamping |
| Storage capacity bounds intake | `storage-logistics.ts:754` (`storageCapacityAvailable`); caller `crop-completion-harvest.ts:467` | source-verified | Wired; a full bin pauses the order with `BIN_FULL` |
| Bin-entry safety gate | `drying.ts:1437` (`binEntryAllowed`); `infrastructure-assets.ts:2009` (`authorizeStorageEntry`); observer assignment `storage.ts:1824` | source-verified | Wired |

## Full trace

- Public tool: `manage_storage` (`src/farmbench/tools/registry/storage.ts:1814`), `store_grain`/`draw_grain`, `get_storage_status`.
- Schema/registration/availability: actions enumerated in the handler (`dry_batch`, `aerate`, `prep_bin`, `bait`, `move`, `hold_flowers`, `protect_clamp`, `assign_bin_observer`); one registration; closed schema; exported (`registry.ts:844`).
- Handler: `storage.ts:1820-1862` dispatches; `dryBatch` uses `planDryerBatch`/`estimateDrying`; `aerateStorage` uses the aeration equilibrium; bin entry requires an observer and a safe atmosphere.
- Engine mutation: lot moisture, grade, quantity, value; wet-holding hours; structure pest population and prep stamps.
- Scheduler/Night: `market-system.ts:436-700` (shrink, heating, grade aging, pests, co-storage risk, ledger), `agronomy.ts:2138-2152` (stored quality and root frost exposure).
- Observation: `get_storage_status`, `inspect_stored_grain`, field status storage fields, alerts (`STORAGE_PEST_SPREAD`, `WET_HOLDING_LIMIT`, `BIN_FULL`).
- Ledger/NAV: storage shrink posts a `storage` debit (`market-system.ts` shrink ledger block); inventory value feeds NAV.
- Invariants: wet-clock consistency and storage references (`state/invariants.ts:742-801`), safe-integer lot quantity/value (`:1445-1447`).

## Source-verified specifics

- A wet corn lot enters storage with a wet-holding clock stamped at harvest (`withWetHoldingClockAtHarvest`, `crop-completion-harvest.ts:1491-1509`); the clock advances every phase (`market-system.ts:413-418`) and a limit breach raises a `WET_HOLDING_LIMIT` notice pointing at the Night shrink.
- Heating is not a notice-only event: `siloHeatingLossBu` reduces the lot by `SILO_HEATING_LOSS_RATE_PER_DAY` x prep multiplier for one night (`market-system.ts:568-578`).
- The bin prep multiplier reads the persisted prep stamp and the structure's baited flag, and a stale/future-dated prep prices as unprepped (`storage-logistics.ts:690-696`).
- Grain lots shrink once in the market-system Night pass; root lots shrink once in the agronomy Night pass (`market-system.ts:499-507`). Corn is a grain lot, so it takes the market path only.

## Gaps

- No runtime probe: the storage-to-price chain is source-verified, not executed.
- All spoilage, heating and mycotoxin magnitudes are provisional estimates; the prompt's CR-08 caveat (confidence: low) still applies.
