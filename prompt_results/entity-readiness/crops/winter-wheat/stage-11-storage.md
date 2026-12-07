# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

## Stage question

Does a winter-wheat lot store best dry/cool/clean (12-13.5%, prepped/baited bin, <=2-point mixing, aeration), rot fastest wet/warm (wet-holding clock, Night shrink, bin spoilage, silo heating above ~20% and 20 C, mixing spread, mycotoxin/DON), and does spoilage reach the sale price through the persisted grade/value - with `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks` and `binMixingDecision` running at Night or through tools, dry-matter-conserving drying, heat damage only above the stated temperature, and a bin-entry safety gate?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `manage_storage` (`src/farmbench/tools/registry/storage.ts:1814`, actions `prep_bin`, `bait`, `dry_batch`, `aerate`, `enter_bin`, `bin_prep_status`, `move`), `store_grain` (`storage.ts:1869`). |
| Reachable | Pass | Opening hopper bin (1,000 bu) and silo exist (`src/farmbench/engine/scenario.ts:120-170`). |
| Executed | Pass | Night shrink, wet clocks, grade aging and bin prep run in `src/farmbench/engine/market-system.ts:410-580` and `src/farmbench/engine/agronomy.ts:2139`. |
| Effective | Partial for this entity | The storage machinery is live for grain lots with persisted moisture/quality; a zone-harvested wheat lot carries neither moisture nor storage quality, so rot cannot price it. |
| Observable & recoverable | Pass | `bin_prep_status`, storage status, heating notices, mycotoxin index, baiting and drying tools with enabling tools. |
| Settled & durable | Pass | Quantities/value written once per Night; ledger balanced; zero lots dropped (`advanceStoredCropQuality`). |
| Repeatable & economical | N/A | Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| Winter wheat safe storage 12-13.5%, 60 lb/bu, 48-96 h short-term holding | `src/farmbench/catalog/data/grain-handling.json` (`winter_wheat`) | source-verified | Confirmed |
| Bin prep freshness 180 days, multipliers 0.6/0.45/1.0 | `src/farmbench/engine/storage-logistics.ts:330-339`, `666-696` (`binPrepSpoilageMultiplier`) | source-verified | Confirmed |
| Prep multiplier is consumed at Night | `src/farmbench/engine/market-system.ts:520-545` | source-verified | Confirmed |
| Mixing limit 2 points and spoilage share | `src/farmbench/engine/storage-logistics.ts:1143` (`BIN_MOISTURE_SPREAD_LIMIT_PCT`), `1158-1205` (`binMixingDecision`), `1207-1220` (`binMixingSpoilageShare`) | source-verified | Confirmed |
| Mixing is enforced at intake and priced at Night | `src/farmbench/tools/registry/storage.ts:2094`; `src/farmbench/engine/drying.ts:314`; `src/farmbench/engine/market-system.ts:545-575` | source-verified | Confirmed |
| Night grain shrink | `src/farmbench/engine/drying.ts:388` (`grainNightShrinkLoss`) called at `market-system.ts:561` | source-verified | Confirmed |
| Bin spoilage helper | `src/farmbench/engine/storage-logistics.ts:1235` (`binSpoilageLossBu`) consumed by `drying.ts:371` and `storage-logistics.ts:1288` | source-verified | Confirmed |
| Silo heating predicate and one-night loss | `src/farmbench/engine/storage-logistics.ts:1018-1046` (`siloHeatingRisk`), consumed at `market-system.ts:550-580` | source-verified | Confirmed |
| Wet-holding clocks advance every phase | `src/farmbench/engine/storage-logistics.ts:788` (`advanceWetHoldingClocks`) called at `market-system.ts:415` | source-verified | Confirmed for lots that carry a clock |
| Wet clock is stamped at harvest only for wet whole-field lots | `src/farmbench/engine/drying.ts:118-140` (`withWetHoldingClockAtHarvest`), called at `crop-completion-harvest.ts:1490-1505` | source-verified | Zone lots carry none |
| Stored quality/grade aging | `src/farmbench/engine/crop-quality.ts:1218` (`advanceStoredCropQuality`) called at `agronomy.ts:2139`; `2782` (`grainGradeAfterStorageDays`) called at `market-system.ts:232` | source-verified | Needs `storageQuality`, which zone lots lack |
| Aeration equilibrium and mycotoxin index | `src/farmbench/engine/drying.ts:809` (`aerationEquilibriumMoisturePct`), `918` (`mycotoxinRiskIndex`), used at sale (`markets-tool-sell-spot.ts:573-600`) and in `manage_storage` | source-verified | Confirmed |
| Drying conserves dry matter | `src/farmbench/engine/drying.ts:144-215` (`estimateDrying`: `qty*(100-m)/(100-target)`); engine `dryGrainLot` used at `storage.ts:930-950` | source-verified | Confirmed |
| Dryer capacity is bounded | `src/farmbench/engine/drying.ts:713` (`planDryerBatch`), `MAX_DRYER_BUSHELS_PER_CALL` | source-verified | Confirmed |
| Heat damage only above the air ceiling | `src/farmbench/engine/drying.ts:1453-1490` (`MAX_DRYING_AIR_TEMP_C = 60`), `dryingHeatShare`, consumed at `storage.ts:895-925` | source-verified | Confirmed |
| Bin entry safety gate | `src/farmbench/engine/drying.ts:1437-1451` (`binEntryAllowed`), consumed at `src/farmbench/engine/bin-entry.ts:207`, `infrastructure-assets.ts:2027`, `tools/registry/infrastructure.ts:523` | source-verified | Confirmed |
| Storage-sensitive flag is honoured | `src/farmbench/catalog/crops.ts:250-266`; `isStorageSensitiveCrop` at `market-system.ts:575-580` | source-verified | Confirmed |
| Spoilage reaches sale price | Night shrink reduces lot quantity/value (`market-system.ts:560-640`); grade cap at sale (`src/farmbench/engine/crop-quality.ts:2637` `settlementGradeCapForLot`) and `market-sale-paths.ts:474` | source-verified | Confirmed |

## End-to-end trace

1. Public tool: `store_grain`, `manage_storage`, `haul_load`, `settle_elevator`.
2. Schema/registration/availability: storage domain, `M/A/E` for manage, store actions.
3. Handler: `storeGrain`, `dryBatch`, `prepBin`, `baitStoragePests`, `aerateStorage`, `enterBin`.
4. Engine mutation: inventory lot moisture/quantity/value write, `storageQuality` stamp, bin prep record, pest population.
5. Scheduler/Night: `market-system` Night shrink/heating/aging; agronomy `advanceStoredCropQuality`.
6. Observation: storage status, bin prep status, mycotoxin index, heating notices, `WET_HOLDING_LIMIT`.
7. Ledger/NAV: inventory write-down (`losses`/`inventory`), drying cost and fuel, sale proceeds.
8. Invariants: lot quantities non-negative safe integers, daily totals.

## Source-verified specifics

- Winter wheat's ideal and safe storage bands are both 12-13.5%; the elevator drying gate is 13.5% and the severe gate 16%.
- The 2-point mixing limit and the `0.04` per-point spoilage share above it are applied to every co-located bin lot, not just wheat.
- A prepped bin cuts Night spoilage 40%, baited cuts it a further 25% (to 0.45x), and a stale (>180 days) or cross-year prep record is treated as unprepped.
- The bin-entry gate requires >=19.5% oxygen, no crusted grain, a safety harness and a standby observer.

## Gaps

- Zone-harvested wheat lots carry no `moisturePct` and no `storageQuality`, so the wet clock, silo heating and grade-aging paths have nothing to price; storage risk for the shipped harvest is inert (WW-C02).
- The DON/mycotoxin path for wheat receives no wheat DON value (WW-M01).
