# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage question.** Do soybeans store best dry, cool, clean and aerated (11-13% safe, 13% ideal), with bin prep and baiting cutting spoilage (fresh 180 days; 0.6 prepped / 0.45 baited / 1.0 unprepped), a >2-point moisture spread spreading damage, and wet-warm lots rotting fastest - wet holding clock at harvest, `grainNightShrinkLoss`/`binSpoilageLossBu`, `siloHeatingRisk` above roughly 20% moisture and 20 C for a day, `binMixingSpoilageShare`, `mycotoxinRiskIndex` toward sample grade - with `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks` and `binMixingDecision` running at Night and feeding `settledLotPriceCents`? Is the per-point shrink charged from the 60 lb/bu profile, drying dry-matter conserving, and a bin-entry safety gate present?

**Path reality.** The storage machinery is shared and runs on every stored lot. A zone-harvested soybean lot arrives with null moisture and no storage-quality stamp, so it never enters the wet clock or the grade-ageing ladder.

**Verdict: Fully functional** for the storage system; the zone-lot gap is reported under SBA-01.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_storage`, `store_grain`, `enter_bin` are registered. |
| Reachable | Pass | source-verified | Storage tools are `M/A/E`; bins exist in the opening structures. |
| Executed | Pass | source-verified | Night passes run `advanceWetHoldingClocks`, shrink, heating, grade ageing, co-storage stamps. |
| Effective | Pass | source-verified | A wet/warm/neglected lot loses bushels and grade, which lowers the sale price. |
| Observable & recoverable | Pass | source-verified | Storage status shows moisture, risk index, heating flag, prep freshness and enabling tools. |
| Settled & durable | Pass | source-verified | Shrink writes the lot once per Night and reconciles with the storage ledger. |
| Repeatable & economical | Pass | source-verified | Deterministic; prep/baiting/aeration are paid choices with modelled returns. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Safe band 11-13, ideal 13, holding 72-120 h, test weight 60 | `src/farmbench/catalog/data/grain-handling.json` soybean profile | source-verified | Confirmed |
| `safeStorageMoisture` compares moisture to a ceiling | `src/farmbench/engine/drying.ts:93-100` | source-verified | Confirmed (returns a boolean despite the noun name) |
| Drying conserves dry matter | `drying.ts:144-193` (`output = qty x (100-m)/(100-target)`), `:449-499` (`dryGrainLot`) | source-verified | Confirmed |
| Dryer batch planning and capacity cap | `drying.ts:713-...` (`planDryerBatch`), 500 bu/h x 10 h = 5,000 bu window per [[crop-operations]] | source-verified | Confirmed |
| Aeration moves moisture toward the EMC | `drying.ts:809-...` (`aerationEquilibriumMoisturePct`), applied in `drying.ts:1735-1775` (aerate handler) | source-verified | Confirmed |
| Wet-holding clocks advance every phase | `src/farmbench/engine/storage-logistics.ts:788-...` (`advanceWetHoldingClocks`), called from `src/farmbench/engine/market-system.ts:413-434` | source-verified | Confirmed |
| Clock is stamped at harvest above the safe ceiling | `drying.ts:1301` (`withWetHoldingClockAtHarvest`), called at `crop-completion-harvest.ts:1491-1509` | source-verified | Confirmed |
| Night shrink for wet / staged / neglected / prepped bins | `drying.ts:296-419` (`grainNightShrinkLoss`), `:310-380` (branch order), called at `market-system.ts:561-567` | source-verified | Confirmed |
| Bin prep multipliers 0.6 / 0.45 / 1.0, fresh 180 days | `storage-logistics.ts:333-339`, `:666-696` (`binPrepSpoilageMultiplier`), `:330`/`:705-...` (freshness) | source-verified | Confirmed |
| Two-point mixing limit and spoilage share | `storage-logistics.ts:1143-1213` (`BIN_MOISTURE_SPREAD_LIMIT_PCT`, `binMixingDecision`, `binMixingSpoilageShare`), `:1235-...` (`binSpoilageLossBu`) | source-verified | Confirmed |
| Mixing decision is a real tool gate | `src/farmbench/tools/registry/storage.ts:2094` (`binMixingDecision` in `store_grain`) | source-verified | Confirmed |
| Silo heating thresholds (grain: >20% / >20 C / >24 h; oilseed: >15% / >15 C / >12 h) | `storage-logistics.ts:996-1041` (`SILO_HEATING_GRAIN_THRESHOLDS`, `SILO_HEATING_OILSEED_THRESHOLDS`, `siloHeatingRisk`), `:1120` (`SILO_HEATING_LOSS_RATE_PER_DAY` 0.002) | source-verified | Confirmed |
| Heating is a real one-night bushel loss | `market-system.ts:550-589` (predicate + `siloHeatingLossBu`) | source-verified | Confirmed |
| Mycotoxin index and sample-grade threshold | `drying.ts:918-962` (`mycotoxinRiskIndex`), `:854-856` (`MYCOTOXIN_RISK_COEFFICIENT` 0.02, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` 50), `:970-...` (`effectiveGradeForLot`) | source-verified | Confirmed |
| Grade ages in storage | `src/farmbench/engine/crop-quality.ts:2782-2808` (`grainGradeAfterStorageDays`), Night writer `market-system.ts:199-246` (`ageStoredGrainGradesNight`), called at `:624` | source-verified | Confirmed |
| `storage_sensitive` accelerates shrink and ageing | `drying.ts:293` (`STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` 1.25), `:412-418`; `crop-quality.ts:2791` (1.5x days) | source-verified | Confirmed |
| Co-storage contagion is stamped at Night | `drying.ts:1100-1160` (`coStoredMycotoxinRisk`, `ownMycotoxinRiskIndexForCoStorage`), `market-system.ts:629` | source-verified | Confirmed |
| Spoilage reaches the sale price | `market-sale-paths.ts:474-710` reads grade and lot quality; `sell-spot.ts:583-603` caps the grade on mycotoxin; `effectiveGradeForLot` at `drying.ts:970` | source-verified | Confirmed |
| Shrink at the elevator is 3 **percent** per point | `src/farmbench/engine/elevator.ts:251-290` (`elevatorScaleShrink`), catalog `elevator_shrink_pct_per_moisture_point` 3 | source-verified | Confirmed; the prompt's "3¢/bu/pt" is inaccurate |
| Bin entry has a safety gate | `drying.ts:1437-...` (`binEntryAllowed`), `src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry`, `src/farmbench/engine/bin-entry.ts:162` (dust/fire risk) | source-verified | Confirmed |
| Zone-harvested lot has no moisture or storage stamp | `src/farmbench/engine/crop-zones.ts:1092`, `:1132-1155` (no `storageQuality` for grain) | source-verified | Consequence of SBA-01 |

## End-to-end trace

- **Public tools:** `store_grain` (`storage.ts:1869`), `manage_storage` (`storage.ts:1814`, actions include dry, aerate, prep/bin bait, enter bin), `enter_bin`.
- **Schema / registration / availability:** registry entries; no prerequisite.
- **Handler:** `store_grain` checks capacity, unit, moisture spread and handling class; `manage_storage` runs drying/aeration/prep/entry.
- **Engine mutation:** market Night pass advances wet clocks, removes bushels, posts storage loss, ages grades and stamps co-storage; agronomy Night pass regrades root/produce/forage lots via `advanceStoredCropQuality` (`agronomy.ts:2137-2144`).
- **Scheduler / Night:** `createMarketSystem` (`market-system.ts:305`) is the grain Night authority; `createAgronomySystem` handles the specialty classes.
- **Observation:** `get_storage_status`/structures rows publish moisture, risk index, heating flag and enabling tools (`observe-views-slices.ts:148`, `:203-206`).
- **Ledger / NAV:** storage loss and heating loss post to the storage/losses accounts; inventory NAV drops with bushels.
- **Invariants:** wet-clock validity and storage unit match (`state/invariants.ts:742-801`).

## Source-verified specifics

- The wet clock counts down from the catalog 72-120 h short-term holding band, not a fixed constant.
- `grainNightShrinkLoss` converts pounds-denominated oilseed lots to bushel-equivalents on the catalog weight basis and back, so a soybean-style grain lot and an oilseed lot share one curve.
- A prepped bin is 0.6x, baited 0.45x, unprepped 1.0x; prep is worthless once the bin holds more than ~2% of capacity or the stamp is stale.
- Heating uses a provisional 25 C warm-grain assumption because lots carry no temperature probe (`market-system.ts:455-458`).
- `advanceStoredCropQuality` and `ageStoredGrainGradesNight` are separated by the `storability` field so no lot is regraded twice.

## Gaps

- **Low (SBA-12):** `safeStorageMoisture` is named like a value but returns a boolean.
- **Low:** a zone-harvested soybean lot (no moisture, no storage stamp) is invisible to the rot and ageing systems.

Test-weight and shrink notes are reported under stages 9, 10 and 13.
