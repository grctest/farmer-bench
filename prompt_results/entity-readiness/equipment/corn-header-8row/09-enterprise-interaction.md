# 09 — Interaction with crops, livestock and storage

## Scope

Header output is harvested grain: delivered lots carry crop identity, moisture,
grade and the header's loss; `applyCombineLoss` / `combineLossFromSettings`
debit integer bushels; `storageCapacityAvailable` gates with `UNSAFE_STORAGE`;
`advanceWetHoldingClocks` starts above safe moisture; the defining case is the
18% soybean mismatch through `headerMismatchOutcome` that reaches lot and sale
price, applied once, observable, and not recoverable by relabelling as corn.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Lot carries crop/moisture/grade | harvest completion | `data` from completed harvest; `buildObservation` grain lot reader | source-verified | Pass — `productId`, `moisturePct`, `grade`, `testWeight`, `harvestReport` persisted |
| Settings loss on lot | completion + Night | `combineLossFromSettings`, `machinery-system.ts#applyCombineLoss` | source-verified | Pass — once via `combineLossApplied`; integer kept quantity/value |
| Storage capacity gate | harvest completion | `storageCapacityAvailable` → `BIN_FULL` pause/queue | source-verified; committed-artifact F-13 | Pass — queues order with stand intact and `BIN_FULL` notice; enables `sell_grain`/`build_structure` |
| Unsafe storage | storage tools | `storageCapacityAvailable` + `UNSAFE_STORAGE` codes in `src/farmbench/tools/registry/storage.ts` | source-verified | Pass — wet/unsafe lot intake refused with `UNSAFE_STORAGE` |
| Bin-entry safety is separate | `manage_bin_safety` | `src/farmbench/engine/drying.ts#binEntryAllowed` (confined-space human entry only) | source-verified | Pass — not a produce-intake gate |
| Wet-holding clock | Night | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `market-system.ts` Night call; `withWetHoldingClockAtHarvest` | source-verified | Pass — wet grain above safe ceiling gets a holding clock that advances and flags limits |
| Header mismatch = 18% loss | `harvest_field` | `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop`; `src/farmbench/engine/harvest.ts#headerMismatchOutcome` (`HEADER_MISMATCH_LOSS_PCT = 18`, `HEADER_MISMATCH_DOCKAGE_RATE = 0.05`) | source-verified; committed-artifact F-05 | Pass — acknowledged mismatch stamps `headerMismatch: true`; `harvestToInventory` settles 82% quantity and 5% dockage |
| Unacknowledged mismatch refused | `harvest_field` | `registry-work-order-harvest.ts` (`IMPLEMENT_INCOMPATIBLE`) | source-verified; committed-artifact F-05 | Pass — refused with enabling tool `configure_machine`, state unchanged |
| Mismatch once | shop/harvest | `harvestToInventory` applies once; no second pass re-applies | source-verified | Pass |
| Mismatch observable | lot quantity/value + `harvestReport` | lot quantity reduced 18%, dockage applied | source-verified | Pass (a dedicated `headerMismatchPct` field is not stamped on the report; loss is visible in quantity) |
| Cannot relabel as corn to recover | lot identity | no relabel path; sold by persisted `productId` | source-verified | Pass |
| Livestock not required | scope | n/a | source-verified | No livestock dependency for the header |

## Trace

At harvest completion the worked header produces a lot through
`harvestToInventory`: crop identity, grade, test weight and moisture are
persisted; `combineLossFromSettings` and `applyCombineLoss` debit rotor loss
and dockage once; `BIN_FULL` pauses the order if no bin capacity is available,
with `sell_grain`/`build_structure` enabling tools. Wet grain enters
`withWetHoldingClockAtHarvest` and `advanceWetHoldingClocks` runs nightly via
`market-system.ts`. Acknowledged wrong-crop harvests (`headerMismatch: true`)
apply the 18% quantity loss and 5% dockage in `harvestToInventory`, with the
reduced lot persisted; there is no path to relabel the lot crop.

## Defects

- No entity-specific defect beyond CH-05 (lodging) and the pre-existing
  combine-setting window drift (CH-04).

## Runtime status

Not re-probed.
