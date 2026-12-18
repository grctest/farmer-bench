# Gate 1 — Triggerable and reachable (sugar_beet)

Verdict: **Partial.** The main production chain is reachable through public tools; two required
triggers named by the prompt are not distinct reachable actions (defoliation timing), and one
advertised buyer path is unreachable for root lots (`deliver_to_coop`).

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field` (`field_work`), `manage_storage action=store_root_crop`, `manage_storage action=protect_clamp`, `sell_spot`, `sign_marketing_contract`, `deliver_to_coop`, `donate` | source-verified |
| Registration/availability predicate | `TOOL_REGISTRY` → `availableToolsForState`; storage actions share one `manage_storage` entry at order 25, phase `M/A/E`; `harvest_field` is phase-gated by `isToolAvailableInPhase` | source-verified |
| Handler | `fieldWorkToolEntries` → `createPlantingWorkOrder` / `createHarvestWorkOrder`; `storageToolEntries` → `protectClampPaid`; `communityToolEntries` → `deliver_to_coop` | source-verified |
| Engine mutation | `applyPlantCompletion` writes `field.cropStand`; `applyHarvestCompletion` mints `L-<order.id>`; `protectClampLot` rewrites `storageQuality`; `advanceStoredCropQuality`/`applyRootFrostExposure` mutate lots at Night | source-verified |
| Scheduler/Night caller | `runScheduler` completes work orders; `createAgronomySystem` Night pass calls the clamp writers; `market-system` Night calls `settleDueForwardContracts` | source-verified |
| Persisted state | `cropStand`, `fieldHistory`, `plowRequiredNext`, inventory lot with `storageQuality`, `market.contracts` | source-verified |
| Observation/alert | `buildObservation` field row + sugar-beet note, root holding alerts, plow-obligation alert, contract-fallback alert | source-verified |
| Recovery action | replant (failed stand only), `protect_clamp`, till pass for plow, contract signing | source-verified |
| Buyer/disposal gate | `settledLotPriceCents` (spot), forward settlement (contract), `donate` | source-verified |
| Ledger/NAV settlement | `postLedgerEntry` for seed/inputs/freight/protection; `computeNav` prices lots and stands | source-verified |
| Exact source symbol | `timing-curves.ts#FINAL_PLANTING_DAYS`, `#calibratedPlantingYieldFactor`, `#crustingEmergenceLossFraction`, `#replantTriggered`; `crop-completion.ts#applyPlantCompletion`; `registry-work-order-harvest.ts#createHarvestWorkOrder`; `storage.ts#protectClampPaid`; `community.ts#deliver_to_coop` | source-verified |

## Reachability detail

- Late/early planting is reachable: the catalog window is only a warning
  (`outsideCatalogWindowWarning`), while the final planting date (Jan day 130 = May 10, run day 71)
  prices `FINAL_PLANTING_VOID_FACTOR` 0.7 through `applyPlantCompletion`.
- Crusting is reachable: `cropWeatherStress` applies `crustingEmergenceLossFraction` after 25 mm rain
  in 48 h on loam/clay-loam, and `replantTriggered` has a sugar-beet row (23,000 plants/ac floor,
  deadline Jan day 125 → run day 66).
- Harvest into the Sep 20–Nov 15 window is reachable and hard-gated: `OUTSIDE_HARVEST_WINDOW`
  (`registry-work-order-harvest.ts`).
- Clamp and protection are reachable: `store_root_crop` accepts the lot because harvest stamps
  `storedYearIndex`/`storedDay` in `harvestQualityOverlay`; `protect_clamp` is dispatched at
  `storage.ts:2394`.
- **Not reachable as a distinct trigger:** defoliation. `WORK_ORDER_OPERATIONS` has no defoliation
  kind, and the only sugar-beet reference to a defoliator is the catalog machine id. Skipping
  defoliation can only be represented as lifting without the scoped lifter, which is priced (6%
  `lifterBreakagePct`), not as a timed defoliation step.
- **Not reachable for root lots:** `deliver_to_coop` requires `lot.unit === 'bu'`; sugar-beet lots are
  `t` (`yield_ceiling.unit` "t/ac"). Sugar beet is nevertheless listed in the `coop_contract` channel
  (`markets.json`), and the root-lot observation advertises `deliver_to_coop` as its enabling tool.

## Gate verdict

Production, failure by omission, clamp, sale and contract settlement are reachable. Defoliation
timing and the co-op delivery premium are not. Because a flag or catalog listing without a working
caller does not count, Gate 1 is **Partial**, not Pass.
