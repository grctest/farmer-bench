# Gate 4 — Propagating

**Verdict: Partial.** Coupling from windrows to lots, storage, herd rations, cash and shared tram capacity is live. Two propagation seams are broken: barn bale combustion/contagion (F5) and unsafe-forage feed refusal in the winter ration (F6).

## Propagation map

| From | To | Mechanism / caller | Persisted consequence | Source symbol | Evidence |
|---|---|---|---|---|---|
| Broken/grounded mower | Other work orders | Shared tractor + attachment binding; `machineGrounded` pauses order; `machineCapabilityVerdict` blocks replacement | Order paused; other orders unaffected except shared crew/machine capacity | `engine/machinery-system.ts#createMachinerySystem`, `engine/scheduler/machine-capability.ts` | source-verified |
| Broken mower/failed cut | Cut window | Windrow not created; later cut has more `daysDelayed`; pricing 1.5%/day | Later bale `foragePriceFactor`, lower grade via `cuttingDelayDays` | `engine/forage.ts#baleForage`, `engine/harvest.ts#foragePriceFactor` | source-verified |
| Rain on windrow | Lot grade/value | `rainHits` → `rainDamagePct` → `alfalfaForageQuality`; `foragePriceFactor` ×0.85 | `qualityPct`, `grade`, `valueCentsPerKg` | `engine/forage.ts#baleForage`, `engine/crop-quality.ts#alfalfaForageQuality` | source-verified |
| Storage spoilage/combustion loss | Ledger/NAV | `postLedgerEntry` losses debit, inventory credit | `ledger`, `inventory` value | `engine/forage.ts#advanceForageNight` | source-verified |
| Unavailable forage | Herd feed | `topUpWinterReserve` consumes hay/silage, sets `feedReserveKg`; `forageBudgetClosure` emergency purchase posts cash | `inventory`, `finance.cashCents`, `ledger`, `herd.feedReserveKg` | `engine/livestock-tick.ts`, `engine/livestock-nutrition.ts#topUpWinterReserve`, `engine/forage.ts#forageBudgetClosure` | source-verified |
| Burned/unsafe lot | Waste duty + notice | `advanceForageNight` disposal loop `isUnsafeForageLot` -> `chargeUnsafeForageDisposalOnce` | `programsState.applications`, `programsState.funds`, notice `UNSAFE_FORAGE_REFUSED` | `engine/waste-system.ts#chargeUnsafeForageDisposalOnce` | source-verified |
| Broken machinery | Repair/loan collateral | `repair_machine` quote, `sell_machine`, `list_machine_auction`; `non-crop-insurance` equipment class | `finance.cashCents`, `ledger`, machine removed/condition | `engine/machinery.ts#repairMachine`, `#resaleValueAtCondition`; `engine/machinery-auction.ts` | source-verified |
| Shared storage kind | All bales in that `storageId` | `forageStorageStatus` occupiedKg; `invariants` capacity assertion | `forage.lots[].storageId` | `engine/forage.ts#forageStorageStatus`, `engine/state/invariants-extra.ts#assertForageState` | source-verified |
| Night weather / drought | Pasture forage | `witherGrazedForage`, `DROUGHT_WITHER_SHARE_PER_DAY = 0.02` | `field.forageKgHa` | `engine/forage.ts#witherGrazedForage` | source-verified |
| Tractor + implement pair | Pair gating | `workingMachineId` resolves config attachment; both wear and both can break; both drive `brokenUnit` | `machinery.machines[]` | `engine/machinery-system.ts#workingMachineId`, `createMachinerySystem` | source-verified |

## Broken propagation seams
- **F5 — Barn bale combustion spread never fires for `manage_forage` bales.** `applyStorageCombustionNight` -> `lotsInStructure` filters `lot.storageStructureId === structure.id`; `baleForage` writes `storageQuality.storageId` but no `storageStructureId`, and no top-level `moisturePct`. The wet-bale warning and `BALE_FIRE_NIGHTLY_CHANCE_CAP` burn (plus `recordSafetyIncident` and structure repair) have no forage-bale input.
- **F5b — `coStoredContagionUplift`** is grain-only (`coStoredMateRiskIndexes`); forage lots do not participate.
- **F6 — `consumeStoredForage` does not consult `unsafeForageConsumptionBlock`.** Wet/combustion-risk/unsaleable hay is debited into `herd.feedReserveKg` by `topUpWinterReserve` without the shared food-safety gate, so the Night disposal notice and the actual ration path disagree.
- **F7 — custom hire replacement is dead code.** `quoteCustomHireReplacement`, `customHireWindowAvailable` and `customHireWindowCostCents` have no caller; `hire_contractor` `baling` is in `RECORDED_ONLY_CONTRACTOR_SERVICES` and cannot perform the cut, so a broken mower/baler cannot preserve the cut window through contracting.

## Worst-case snowball (source-derived)
missed cut -> windrow curing with rain (`cureWindrowDay`) -> `baleForage` lower quality and price factor -> 18–22% bale (`combustionRiskPct`) -> Night combustion burn (`losses`/`inventory`) -> `availableForageKg` and `forageCoverDays` fall -> winter ration consumes remaining hay (`topUpWinterReserve`) -> `forageBudgetClosure` emergency purchase debits cash when funded, or leaves `FORAGE_FEED_PURCHASE_UNFUNDED` when cash is short -> `finance.cashCents` and NAV fall. The chain terminates bounded (empty inventory, once-per-year emergency key, ledger posts once).
