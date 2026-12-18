# Gate 4 — Propagating

**Gate verdict: Partially functional.** Real coupling exists to cooler capacity, rotation pathogen pressure, florist headroom, receivables/cash and co-held lots, but the two default-path seams (zone quality neutral; failed-cooler state not shared by `sell_direct`) break propagation of the primary neglect and cold-chain failures.

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `manage_bees` (apiary), `harvest_field`, `manage_storage action=hold_flowers`, `sell_direct`, `settle_florist_demand`, `build_structure`/`repair_structure`, `create_planting_work_order` (successor crop). |
| Registration / availability | `apiaryToolEntries#manage_bees` (order 82), `fieldWorkToolEntries`, `storageToolEntries`, `marketChannelsToolEntries`, `structuresToolEntries`. |
| Handler | `evaluateCropKillGates` (`agronomy.ts:1869`), `rotationPathogenPressure` (`crop-quality.ts:1722`), `flowerCoolerCapacityGate` (`infrastructure-assets.ts:506`), `flowerDemandHeadroom` (`flower-enterprise.ts:447`), `settledLotPriceCents` (`market-sale-paths.ts:476`). |
| Engine mutation | `stand.infectionPressure`, `foldedQuality`, `cumulativeQuality`; `lot.grade`, `storageStructureId`; `settlements[]`; `cash`/`crop_sales`/`losses` ledger. |
| Scheduler / Night caller | Daily agronomy tick (`agronomy.ts#createAgronomySystem`), Night decay (`crop-quality.ts:1264`), Night cooler energy (`market-system.ts:551`), Night notices. |
| Persisted state | `fieldHistory[]`, `zoneSoils`, `structures[].condition`, `extendedSystems.flowerDemand.settlements`, `inventory[]`. |
| Observation / alert | `flowerCoolerAlerts` (`COOLING_REQUIRED`, `COOLER_FULL`, `FLOWER_BUNCH_ONLY`), `fieldDecisionProjection`, `get_flower_enterprise_budget`. |
| Recovery action | Rent hive, change rotation, build/repair cooler, settle/dispose, re-cut in a later window. |
| Buyer / disposal gate | `flowerCoolingGate` at `sell_direct` (`market-channels.ts:799`), headroom at `settle_florist_demand`. |
| Ledger / NAV | Cash and receivables from sale; losses from disposal; cooler operating debits feed enterprise cost stack. |
| Evidence | **source-verified**. |

## Real propagation paths

1. **Bees/hive → stand → grade** — `POLLINATION_EFFECT_SENSITIVITY.light` and `CROP_POLLINATION.cut_flowers=[0.5,light]` (`bees.ts:594-637`); `pollinationFactor` (`bees.ts:688-713`) enters `advanceCropStandTick` and scales `biologicalYieldPerAcre` (`phenology.ts:818-824`) on whole fields. Propagation to *grade* is broken (F6) and absent on zones (F1), so a missing hive cannot reliably lower a bunch's grade.
2. **Diseased predecessor → successor stand** — `ROTATION_PATHOGEN_HOST_GROUPS.cut_flowers='sclerotinia'` (`crop-quality.ts:1669`), sharing the group with `sunflower`, `dry_bean`, `sunflower_flowers` (`:1664-1667`). `rotationPathogenPressure` (`:1722-1735`) compares host groups across `fieldHistory`, and `refinedRotationQualityFactor` multiplies by `1 − 0.08×pressure` (`:675`). Live reader: whole-field management quality via `refinedRotationQualityFactor` (`agronomy.ts:2038`); zoned path neutral (F1). **Exact host membership verified.**
3. **Cooler capacity → other lots** — `flowerCoolerLoadBunches` sums `lot.quantity` of lots with `storageStructureId === coolerId` (`infrastructure-assets.ts:401-415`); `flowerCoolerCapacityGate` refuses an over-capacity hold with `COOLER_FULL` (`storage.ts:1803-1806`). Contention forces a later lot to fail `hold_flowers`, which leaves it unheld and (on the zoned path) decaying at no-cooler rates. Whole-field lots bypass this because they are minted with setpoints but no structure id (F2).
4. **Cooler condition → all held lots at settlement** — `flowerLotHoldingFailed` returns true if the stamped structure is missing, wrong unit/capacity, below `STRUCTURE_FAILED_CONDITION_PCT`, or its asset failed (`infrastructure-assets.ts:554-576`); `settleFloristDemand` then forces `cull` (`flower-enterprise.ts:523-524`). **Not shared** with `sell_direct` (F16) — a second buyer reads different truth.
5. **Florist headroom → other settlements** — `settlements` rows are keyed `${Y}:${cropId}:${d}` (`:496`) and summed per crop/year to derive headroom (`:454-460`); a second same-day call returns `ALREADY_SETTLED` (`:498-500`). But `sell_direct` does not read this seam at all (F17).
6. **Receivables/NAV → co-held lots** — `salePostings` and `cropRevenueCents` (`flower-enterprise.ts:223-251`) read ledger credit `crop_sales` per crop; the shared cooler pool is allocated across both flower crops by bunch activity (`flowerCoolerAllocation:350-368`) so failure of one crop's cooler changes the other's reported cost line. The leftover-lot value bug (F5) corrupts this NAV view.

## Per-entity verdict (gate 4)

| Entity | Propagation verdict |
|---|---|
| Crop | Rotation host membership real and live on whole-field; zoned path drops it (F1). |
| Stand | Cut counter/cut crew shared across whole/zoned via `flowerCutCycleForYear`, but crew/PPE gate missing on zoned (F4). |
| Bunch lot | Cooler capacity and condition propagate through real persisted ids; whole-field lots escape (F2/F16). |
| Florist outlet | Headroom persists and dedupes; second outlet bypasses it (F17). |
