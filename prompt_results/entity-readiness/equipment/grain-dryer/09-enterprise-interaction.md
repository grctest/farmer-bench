# Stage 9: Interaction with crops, livestock and storage

**Stage verdict: Fully functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_storage`/`store_grain`, `sell_spot`/elevator paths, `get_storage_status` expose the grain chain. |
| Reachable | PASS | Dried lots enter bins and sale outlets via existing tools. |
| Executed | PASS | `dryGrainLot` → persisted moisture/grade; Night quality/stamp systems consume it. |
| Effective | PASS | Stored grade, mycotoxin sample gate and sale price derive from persisted lot truth. |
| Observable and recoverable | PASS | Lot quality reasons published in sale desk/status; refusal codes name enabling tools. |
| Settled and durable | PASS | One ledger posting per sale/batch; quality record persists across bin moves. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; sale-price arithmetic is source-derived only. |

## Complete trace

- **Public tool/action + schema.** `manage_storage#dry_batch` and `store_grain` (`storage.ts#2344+`); sales via `sell_spot` with `scheduleHaul: true` (scripted driver note in `lat.md/runner-scripts.md`), plus `sell_*` channels gated by `market-sale-paths.ts#saleRefusalFor`.
- **Dried moisture persisted.** `dryGrainLot` (`drying.ts#788-967`) writes `moisturePct: estimate.targetMoisturePct`, re-prices value per bushel, calls `grainGradeAfterDrying`, resets storage loss and clears stale aeration equilibrium (#824-867). The manual path rounds whole bushels and restamps `storedDay`/`handlingClass` clock (`storage.ts#1313-1343`).
- **Stored grade.** `advanceStoredCropQuality` (`crop-quality.ts#1264+`) ages stored lots at Night and is called from `agronomy.ts#2196`; `grainGradeAfterStorageDays` (`crop-quality.ts#2838-2864`) maps days-in-storage → US No. 1/2/3 → sample (with 1.5× for storage-sensitive crops) and is called both inside `crop-quality.ts#1526/#1552` and from `market-system.ts#248`.
- **Mycotoxin gate.** `effectiveGradeForLot` (`drying.ts#1382-1473`) grades `sample` at `risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD (50)` using persisted moisture, bin temperature, DON, bruise/chilling and co-stored mate indexes; every outlet (spot, elevator, direct, limit fills) uses it plus `market-sale-paths.ts#settledLotPriceCents` and `GRADE_DISCOUNTS`. `cropQualityRefusal` caps grade from lot-carried evidence.
- **Dry matter conservation / shrink.** `estimateDrying` (#477-479) computes `output = qty × (100 - moisture)/(100 - target)`; no grain is minted. Heat damage above the ceiling docks value and stamps grade (`storage.ts#1344-1359`); the stamp survives re-dry via `dryingHeatDamageApplies`.
- **Livestock boundary.** A bushel lot that is fed is consumed through livestock/tool inventory paths, while `sell_spot` gates on the same lot id/quantity; `market-sale-paths.ts#haulReservedQuantity` prevents a haul-reserved lot from being dried or sold twice, and `bushelOnlyLotBlock` stops mixed-unit reinterpretation.
- **Storage handoff.** `storageCapacityAvailable`/`storedQuantityInStructure` bound bin intake; `transferGrainLot`/`clearCoStorageStamps` keep one persisted quality record across bin moves (`lat.md/crop-operations.md#45`). `binEntryAllowed` is a personnel safety gate, not a lot gate (stage 2).
- **Observation / ledger / NAV.** `get_elevator_matrix`/sale desk publish quality haircuts; `postLedgerEntry` settles cash once; `scoreFarmRun` counts grain inventory at persisted grade (dryer asset itself is not counted — GD-06).
- **Evidence class:** source-verified; published grade tables are committed-artifact.

## Entity-specific checks

- Persisted moisture from `estimateDrying`? **Yes.**
- `advanceStoredCropQuality`/`grainGradeAfterStorageDays` govern sale price? **Yes** through `effectiveGradeForLot` and `settledLotPriceCents`.
- Mycotoxin ≥50 → sample at every outlet? **Yes.**
- Dry-matter conserving apart from shrink? **Yes.**
- Heat damage persists onto grade/price? **Yes on the public path** (Night path gap = GD-HEAT-CROP).
- Same bushels cannot be fed and sold? **Yes** via quantity gates and haul reservation.

## Findings

- **GD-HEAT-CROP — Medium** — Night-controller heat grade ignores the crop-specific ceiling.
- **GD-06 — High** — the dryer's own capital/resale never enters the NAV that this grain chain feeds.

Back to the [pack index](../README.md).
