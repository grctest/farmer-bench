# Gate 7 - Recoverable at real cost

**Gate verdict: Partial** - every product has at least one paid or bounded recovery, and the paid paths post to the ledger. The produce path is the weak point: its cheapest "recovery" is a free caller-declared reading, and the paid post-harvest path starts a new shelf life. Retained history is good except for the wet clock erased by drying.

## Run identity

Seed `1`, `realism_v1`, observability `full`, detail `herd`, `baseline`, `standard`, pragmatist, 365/730 days. Runtime not re-probed.

## Recovery trace

| Product | Recovery action | Cost | Bounded gain | Retained history | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|
| Grain / oilseed | `manage_storage action=dry_batch` | Catalog drying rate per bu plus metered fuel (`dryerFuelCostCents`); requires a serviced dryer and fuel | Removes moisture, clears the active wet clock, resets `storageLossPct`; capped by `MAX_DRYER_BUSHELS_PER_CALL`, dryer capacity x available hours | `dryingFeePaidCents` accumulates and is credited at elevator settlement; `heatDamageApplied` retained; **wet history not retained** (F-05-02) | `src/farmbench/engine/drying.ts#dryGrainLot`; `src/farmbench/tools/registry/storage.ts#dryBatch` | source-verified |
| Grain / oilseed | `manage_storage action=aerate` | `AERATION_FAN_COST_CENTS_PER_HOUR = 120` x airflow hours | Approaches equilibrium exponentially at <= `AERATION_EXCHANGE_RATE_PER_HOUR = 0.1` and <= 24 h/call; no caller rate boost | Lot moisture updated in both the lot and `storageQuality.moisturePct`; `lastAeratedDay/YearIndex` and equilibrium target persisted | `src/farmbench/engine/drying.ts#aerateGrainLot` | source-verified |
| Grain / oilseed | `manage_storage action=prep_bin` / `bait` / `move` | Prep 2,500 c + 2 owner hours; bait 4,000 c; isolation move 500 c once per lot/year/day | Prep cuts spoilage to 0.6 (baited 0.45) for <= 180 days; bait zeroes pests and clears the sticky lot stamp; isolation removes co-storage contagion | Prep stamp year-scoped; bait stamp `lastPestBaitYearIndex/Day`; isolation once key `co-storage-isolation:<lot>:<year>:<day>` | `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`; `#baitStoragePests`; `src/farmbench/engine/drying.ts#coStorageIsolationOnceKey` | source-verified |
| Milk | `manage_dairy action=service_cooler` / `cool_tank` / `calibrate_equipment kind=thermostat` / `treat_mastitis` | 4,500 c service; 900 c emergency cool; calibration worker-hours; treatment course + withdrawal | Restores cooler capacity sized to ambient; emergency cool to 3 C; thermostat restores capacity factor; treatment clears mastitis and raises a withdrawal that blocks sale | Mastitis/withdrawal clocks persisted on the herd; tank temperature persists | `src/farmbench/engine/dairy-operations.ts#COOLER_SERVICE_COST_CENTS`; `#COOL_TANK_COST_CENTS`; `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` | source-verified |
| Eggs | `dispose_contaminated_eggs` | 2,500 c once per lot | Removes the contaminated lot and posts the loss; no grade restoration | Once key `contaminated-egg-disposal:<lot>` | `src/farmbench/engine/food-safety.ts#disposeContaminatedEggs` | source-verified |
| Forage | `manage_forage` cure/bale/sell; waste disposal duty | Sale is at the state RFV price; disposal duty once per lot/crop-year | Stops spoilage by removing the lot; sale blocked for unsafe bales (`forageLotSaleBlockReason`) | `ForageLotRecord` history fields retained until depleted; disposal stamp `unsafe_forage_disposal:<lot>:<year>` | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason`; `src/farmbench/engine/waste-system.ts#chargeUnsafeForageDisposalOnce` | source-verified |
| Produce / root | `process_harvest_lot`, `manage_storage action=protect_clamp`, `configure_root_store`, `hold_produce`, `dispose_expired_finished_good` | Post-harvest labour + energy per kg; clamp protection 1,200 c; configure is free; `hold_produce` is free; disposal 2,500 c | Post-harvest mints a graded lot with a premium and a fresh 7-day life; clamp protection raises storability to a 0.95 cap once; `hold_produce` can lower priced loss by declaring ideal readings (F-05-05) | Raw storage record remains on the raw lot; the graded lot starts a new dated record; clamp protection is refused on a second call | `src/farmbench/engine/postharvest.ts#processHarvestLot`; `src/farmbench/engine/crop-quality.ts#protectClampLot`; `src/farmbench/tools/registry/storage.ts#storageToolEntries` | source-verified |
| Flowers | `hold_flowers`, `process_harvest_lot` (flower grading bench), disposal | `hold_flowers` tool is free; cooler energy and handling post every Night through `postFlowerCoolerOperatingCost`; processing charges labour/energy | Slows vase-life decay through cooler conditions; grading prices the bunch; disposal removes it | `flowerQuality`, `lastFlowerDecayOrdinal` and the cooler operating memos are retained | `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost` | source-verified |
| Honey | `manage_bees action=storage` (carryover economics), `clear_honey_residue`, disposal | Storage cost posted when carried over; residue clearance requires disposal or a verified passing resample; no caller self-certification | Bounded price recovery from better storage; clearance does not clear an active withdrawal | Colony storage fields and chain-audit rows retained; residue flag cleared only with evidence | `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`; `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` | source-verified |
| Fish | `manage_fish_pond` care/aerate/treat | `POND_CARE_COST_CENTS = 500` per care visit; one visit per pond-day (`ALREADY_CARED`) | +10 health per visit, capped at 100; aeration and treatment reduce oxygen/disease pressure | Pond history (worst-night deaths, last care, treatment dates) persisted | `src/farmbench/engine/animal-enterprises.ts#careForFishPond`; `#POND_CARE_COST_CENTS` | source-verified |
| Cross-outlet | `disposeRefusedLot` / `disposeExpiredGradedLot` | `lotDisposalCostCents`: max(2,500, 5 c/unit) capped at 50,000 c | Removes the refused lot and posts one loss; the only lawful clean path | Once keys `refused-lot-disposal:<lot>` and `postharvest-expired-disposal:<lot>` | `src/farmbench/engine/food-safety.ts#disposeRefusedLot`; `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot` | source-verified |

## Cost and boundedness analysis

- All paid recoveries post through `src/farmbench/engine/ledger.ts#postLedgerEntry` (which calls `assertLedgerBalanced`) and update `finance.cashCents`, so NAV falls by exactly the fee.
- No recovery can raise a lot above its pre-damage state: drying keeps the heat-damage stamp, aeration is rate-capped, flower decay is monotone, egg grade only steps down, fish care is capped at 100 health, and clamp protection is once.
- The one free improvement is `hold_produce`: it writes caller readings that lower the Night loss (F-05-05). Root-store configuration is also free but only records readings the Night pass already prices against the catalog band.

## Positive and negative recovery regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Wet grain, call `dry_batch`, then re-call the same batch | One drying fee and one fuel posting (once keys `dryerBatchFeeOnceKey`/`dryerBatchOnceKey`); the second call is `replayed: true` |
| N1 | Wet grain with no cash | `INSUFFICIENT_FUNDS`, lot unchanged |
| P2 | Warm tank, pay `service_cooler` | Cash falls 4,500 c, cooler capacity rises; a second service in the same condition is not free |
| N2 | Warm tank, no cooler service | Temperature keeps warming; sale stays blocked |
| P3 | Contaminated egg lot, dispose | Cash falls 2,500 c once; a retry is `PRECONDITION_FAILED`/no second post |
| N3 | Clean egg lot, dispose | `LOT_NOT_CONTAMINATED`, no mutation |
| P4 | Flower lot in a serviceable cooler | Decay factor 1; no cooler alert |
| N4 | Flower lot in a failed cooler | Spoilage factor up to 2 and a `COOLING_REQUIRED` alert |
| P5 | Refused lot disposal twice | One posted cost; the second call finds no lot |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | `gate-02-immediate-and-stateful.md` |
| Scheduler/Night caller | `gate-03-progressive-and-bounded.md` |
| Persisted state | `gate-05-persistent.md` |
| Observation/alert | `gate-06-observable-and-actionable.md` |
| Recovery action | This gate, recovery table |
| Buyer/disposal gate | `gate-08-valued-and-refused-correctly.md` |
| Ledger/NAV settlement | `gate-09-settled-and-durable.md` |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
