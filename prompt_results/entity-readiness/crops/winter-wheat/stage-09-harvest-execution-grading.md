# Stage 9 - Harvest execution and quality grading

## Stage question

Does a real winter-wheat harvest require a compatible small-grain header, a calibrated combine and in-window concave/fan/ground-speed settings; are combine loss, cracked-grain dockage, header mismatch and rock ingestion wired into completion; are integer bushels, 60 lb/bu, the 16% severe gate, grade/dockage/sprout markings, nutrient export and the 80 bu/ac ceiling persisted; and does `straw_yielding` mint a real straw lot with its own quantity and sale path?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `configure_machine`, `harvest_field`, `manage_harvest`. |
| Reachable | Pass | `grain_header_20ft` (crop scope includes `winter_wheat`) is in the opening fleet; `combine_class7` present. |
| Executed | Partial | Whole-field completion runs the full grading path; zone commit mints a reduced lot. |
| Effective | Partial | Grade/value/moisture/nutrients/straw move on the whole-field path; the zone lot has no moisture, sprout, DON, combine loss, nutrients or straw. |
| Observable & recoverable | Pass | Rejections are specific (`IMPLEMENT_INCOMPATIBLE`, `CROP_NOT_MATURE`, `OUTSIDE_HARVEST_WINDOW`, `FIELD_NOT_TRAFFICABLE`); a failed settlement is caught and marked failed rather than corrupting state (`src/farmbench/engine/scheduler/index.ts:2508-2525`). |
| Settled & durable | Partial | Whole-field lot posts once with `L-<order>` id; zone lots post per zone with deterministic ids. |
| Repeatable & economical | N/A | Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| Opening fleet has a compatible header | `src/farmbench/catalog/data/equipment.json` `starting_fleet` -> `grain_header_20ft` with `crop_scope` including `winter_wheat`; `src/farmbench/engine/scenario.ts:589-640` | source-verified | Confirmed |
| Header compatibility is checked at booking | `src/farmbench/engine/machinery.ts:967` (`headerCoversCrop`); `src/farmbench/tools/registry-work-order-harvest.ts:420-445` | source-verified | Confirmed |
| Machine configuration is checked | `src/farmbench/engine/machinery.ts:832` (`checkMachineConfigure`), used by `src/farmbench/tools/registry-work-order-activation.ts:1482` | source-verified | Confirmed |
| Combine settings produce loss/dockage | `src/farmbench/engine/harvest.ts:355-...` (`combineLossFromSettings`), `src/farmbench/engine/machinery.ts:1665` (`crackedGrainDockPct`) | source-verified | Confirmed |
| Combine loss is applied to the whole-field lot | `src/farmbench/engine/crop-completion-harvest.ts:832-857`; Night stamp `src/farmbench/engine/machinery-system.ts:1449-1530` targeting lot `L-<order.id>` | source-verified | Whole-field only |
| Zone lots are never stamped by the Night combine pass | `machinery-system.ts:1518-1522` looks up `L-${order.id}` only | source-verified | **Gap** |
| Zone harvest prices combine settings | `src/farmbench/engine/crop-zone-commit.ts:488-500` passes no `combineLossPct`; `harvestZone` default 0 (`src/farmbench/engine/crop-zones.ts:1076-1086`) | source-verified | **Absent** |
| Header mismatch loss is priced | `src/farmbench/engine/harvest.ts:454-500` (`headerMismatchOutcome`, `effectHeaderMismatch`); lot stamp `crop-completion-harvest.ts:1323` and `harvest.ts:838-850` | source-verified | Whole-field (+ zoned acknowledgement) |
| Rock ingestion damage + downtime | `src/farmbench/engine/harvest.ts:517-...`; consumed `crop-completion-harvest.ts:857-871`, downtime applied `880-900` | source-verified | Whole-field |
| Integer bushels / safe-integer lot quantity | `src/farmbench/engine/harvest.ts:846-860` (`Math.round`, safe-integer checks) | source-verified | Confirmed |
| 60 lb/bu realized test weight | `src/farmbench/engine/crop-quality.ts:2698-2740` (`grainTestWeightBand`); persisted `crop-completion-harvest.ts:1288-1330` | source-verified | Whole-field |
| 16% severe moisture gate | Sale: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:487-515` (`ELEVATOR_REJECTED`); settlement cap `src/farmbench/engine/market-sale-paths.ts:498-520` | source-verified | Confirmed at sale |
| Grade/dockage/sprout persisted on the lot | `crop-completion-harvest.ts:1323-1430` | source-verified | Whole-field only |
| Nutrient export reconciled | `crop-completion-harvest.ts:609-620` (`settleCropNutrientsAtHarvest`) | source-verified | Whole-field only |
| 80 bu/ac ceiling bounds the lot | `src/farmbench/engine/yield.ts#yieldPotential` (`catalogMaxYield`), stand `yieldPotentialPerAcre` | source-verified | Confirmed |
| Straw lot minted with own quantity | `crop-completion-harvest.ts:1516-1557`; lot builder `343-354` (`L-<order.id>-STRAW`, kg, value) | source-verified | Whole-field only |
| Straw has a registered sale path | No market channel lists `straw-bedding`; `sell_spot` returns `INVALID_SALE` for an unquoted product (`src/farmbench/engine/markets.ts:575-577` -> price 0) | source-verified | **Gap (WW-H04)** |
| Zone harvest mints no straw lot | `harvestZone`/`applyZoneDECommit` contain no straw branch | source-verified | **Gap** |
| Rejected work rolls back | Work-order refusal returns unchanged state; settlement exceptions are caught into `failCropSettlement` (`scheduler/index.ts:2508-2525`) | source-verified | Confirmed |

## End-to-end trace

1. Public tool: `harvest_field` (`field-work.ts:628`), `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts`), `manage_harvest`.
2. Schema/registration/availability: header/combine-setting fields in the harvest schema (`field-work.ts:628-665`); required `field_id` (`registry.ts:315-317`).
3. Handler: whole-field `createHarvestWorkOrder`; activation binds combine/operator (`maybeActivateCropWorkOrder`).
4. Engine mutation: `applyHarvestCompletion` -> `harvestToInventory` (lot), `settleCropNutrientsAtHarvest`, straw lot, machinery downtime; zone path `harvestZone` -> inventory append.
5. Scheduler/Night: scheduler completion; Night combine-loss stamp; wet clocks; grade aging.
6. Observation: lot grade, moisture, test weight, sprout damage, harvest report; field status.
7. Ledger/NAV: inventory value; sale later posts cash.
8. Invariants: lot quantities safe integers, unique lot ids, stand cleared.

## Source-verified specifics

- The opening grain header covers winter wheat, so the "unmatched header" worst practice is reachable and refused unless `mismatchOverride` is passed; a forced mismatch is then priced (18% field loss + 5% dockage).
- Combine settings are validated at booking (concave 0-30 mm, fan 400-1500 rpm, ground speed 2-12 kph) and priced into rotor loss/cracked-grain dockage.
- The whole-field lot id is `L-<order.id>`; the straw lot `L-<order.id>-STRAW`; the zone lot is `L-<fieldId>-<zoneId>-<cropId>`.

## Gaps

- Zone harvest skips combine loss, moisture, sprout, DON, straw and nutrient export; the Night combine pass cannot reach zone lot ids (WW-C02).
- Straw byproduct has no outlet (WW-H04).
