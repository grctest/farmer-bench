# Stage 9 — Interaction with crops, livestock and storage

**Verdict: Fully functional.** The header's output is a persisted graded grain lot with crop identity, moisture, loss and wet-holding; bin capacity and moisture safety gate intake; mismatch loss is real. The loss driver is same-day weather rather than a persisted stand condition (GH-LOSS-INPUT, Medium).

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `applyCombineLoss` debits correct integer bushels | source-verified | `machinery-system.ts#applyCombineLoss` 1571–1582; `harvest.ts#hasCombineLossApplied` once stamp | pass |
| `combineLossFromSettings` debits loss + dockage | source-verified | `harvest.ts#combineLossFromSettings` 354–412; `crop-completion-harvest.ts#1047–1071` | pass |
| `storageCapacityAvailable` gates a lot (BIN_FULL / UNSAFE_STORAGE) | source-verified | `storage-logistics.ts#storageCapacityAvailable` (762); `crop-completion-harvest.ts#695` → `BIN_FULL`; `tools/registry/storage.ts` → `UNSAFE_STORAGE` (780) | pass |
| `binEntryAllowed` is a human-entry procedure, not lot intake | source-verified | `drying.ts#binEntryAllowed` (1863), live in `bin-entry.ts#210`; docs clarify separation | pass |
| `advanceWetHoldingClocks` starts for above-safe-moisture grain | source-verified | `storage-logistics.ts#advanceWetHoldingClocks` (796); `market-system.ts#528` live caller | pass |
| Header mismatch (corn header on small grain) = real 18% loss | source-verified | `harvest.ts#HEADER_MISMATCH_LOSS_PCT=18`, `#headerMismatchOutcome`, `harvestToInventory` 839–847 | pass |
| Grade from persisted lot, not caller label | source-verified | `crop-quality.ts#harvestGradeForCrop` (2738) wired `crop-completion-harvest.ts#1456`; `market-sale-paths.ts#settledLotPriceCents` | pass |
| Grain cannot be duplicated between bin and ration | source-verified | `consumeInventoryQuantity`, `market-sale-paths.ts#haulReservedQuantity`, lot-id idempotency | pass |
| Stand lodging/wetness persisted on field drives loss | source-verified | no persisted stand `lodgingPct` field; both alert and settlement call `lodgingPercentFromWeather` | **FAIL — GH-LOSS-INPUT** |

## Complete trace

- **Exposed:** `harvest_field`, `sell_grain`/`sell_spot`/`settle_elevator`, `store_*`, `dry_batch`, `get_storage_status`, `get_inventory`.
- **Reachable:** intake rules readout `storage.ts#storageIntakeRuleReadout`; `UNSAFE_STORAGE`/`STORAGE_FULL` with enabling tools `sell_spot`/`sell_direct`/`build_structure`; `CROP_QUALITY_REFUSED`, `NON_BUSHEL_LOT`.
- **Executed:** completion mints `L-<order.id>` with crop, moisture, grade, loss stamp; bin-full requeues; wet-holding clocks advance nightly; haul/drying consume the same persisted lot.
- **Effective:** dockage and loss reduce quantity/value once; grade discounts apply uniformly at every outlet; contaminated/wet lots refused at sale.
- **Observable:** storage status publishes grain temperature and heating estimates; intake rules projected; alerts carry lot ids and enabling tools.
- **Settled / durable:** inventory quantities safe integers; lot stamps persist across transfer/drying; invariants post-invoke.
- **Economical:** no runtime probe.

Findings touching this stage: GH-LOSS-INPUT (Medium).
