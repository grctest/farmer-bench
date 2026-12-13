# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Hay stores best baled at 14-16% moisture, dry and ventilated; wet baling at 22%+ risks spontaneous combustion and must be a hard rejection. A hay/moisture clock must exist rather than only grain-bin logic, `advanceStoredCropQuality` must degrade grade at high moisture, and `safeStorageMoisture`/`mycotoxinRiskIndex` must apply only where relevant. Bin mixing/heating helpers only where genuine, and spoilage must reach the sale price.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Wet baling refusal | `src/farmbench/engine/forage.ts#baleForage` (`WET_BALING_COMBUSTION_RISK` at `WET_BALING_SEVERE_MOISTURE_PCT` = alfalfa profile severe 22) | source-verified |
| Wet-bale sale block | `forage.ts#forageLotSaleBlockReason`, `#haySiloHeatingRisk` (warm holding above 22% refuses) | source-verified |
| Night combustion draw | `forage.ts#advanceForageNight` (`forage.combustion` stream, `FORAGE_COMBUSTION_MAX_LOSS_SHARE` 0.2) | source-verified |
| Forage storage spoilage bands | `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` (barn 0.5%/month, field stack 4%, wrapped bag 1.5%), `#FORAGE_STORAGE_CAPACITY_KG` | source-verified |
| Stored quality ages | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` from `agronomy.ts` | source-verified |
| Safe storage moisture | `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#clearWetClockIfDry` | source-verified |
| Mycotoxin relevance | `drying.ts#mycotoxinRiskIndex`, `#mycotoxinRiskContextForLot` (alfalfa hay profile: safe max 18, no test weight) | source-verified |
| Grain-bin helpers do not apply to hay | `src/farmbench/engine/market-system.ts` grain/oilseed-only shrink path; `forage.ts` is the hay authority | source-verified |
| Spoilage reaches price | `market-sale-paths.ts#settledLotPriceCents`; `forage.ts#baleForage` pricing | source-verified |

## End-to-end trace

- **Public tool/action:** `manage_forage` (`bale`, `sell_forage`, storage), `manage_storage`, `get_storage_status`.
- **Schema/registration/availability:** `storageToolEntries`, forage tool entries.
- **Handler:** `baleForage` -> storage capacity gate -> inventory lot; `advanceForageNight`.
- **Engine mutation:** lot moisture/quality/value; combustion loss.
- **Scheduler/Night caller:** `advanceForageNight` in the shared Night pass.
- **Persisted state/invariants:** forage lots/tests (24-record bounds), inventory; `assertDryingBatchState` analogue.
- **Observation/alert:** wet-bale sale block, storage capacity, storage alert.
- **Ledger/NAV settlement:** balanced loss posting for combustion; sale reads the wet-bale gate.

## Discrepancies

None at this stage. Wet baling above the severe gate is a hard refusal, and the wet-but-baled risk is priced nightly and blocks sale.
