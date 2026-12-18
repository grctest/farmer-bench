# Stage 9 — NAV, value and removal

**Result: fully functional; prior PA-02 and PA-03 are resolved in current source.** Evidence class: **source-verified** (no runtime probe).

Gate summary: Exposed pass · Reachable pass · Executed pass · Effective pass · Observable pass (basis labels and haircut disclosed) · Settled pass (single salvage posting) · Repeatable pass (structure removed once; same-year guards).

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `remove_perennial_block` (`tools/registry/perennial-blocks.ts:505-551`), order 150.7, `field_work`, `M/A/E`, closed schema `fieldId`/`field_id` + `dry_run`; description says "no age adjustment" | source-verified | — |
| Registration / availability | Single entry; owner-hour gate 2h | source-verified | — |
| Handler | `removeBlock(state, fieldId, state.clock)`; success charges owner hours | source-verified | Rejection preserves state |
| Engine mutation | `engine/perennial-blocks.ts#removeBlock` (`:1325-1463`) | source-verified | Removes exactly `PERENNIAL-<fieldId>` |
| Scheduler / Night caller | `engine/finance/structure-wear-night.ts#structuresWearNight` (monthly) and `engine/infrastructure-assets.ts#applyStructureWeatherDamage` write the condition/resale pair that salvage reads | source-verified | No separate salvage writer |
| Persisted state / invariants | Structure `{ id: 'PERENNIAL-<fieldId>', condition: 100, resaleValueCents }`; field `fieldHistory` + `lastPerennialRemovalYearIndex`; structure unique-id invariant | source-verified | Removed structure gone from NAV next tick |
| Observation / alert | `get_perennial_status.salvageValueCents`; result data `salvageBasis`, `navBasisCents`, `removalHaircutCents`, `sameYearRemovalChargeCents`, `removedStructureId`, `removedDiseasePct` | source-verified | Both bases disclosed |
| Ledger / NAV settlement | Removal: one `cash` debit / `equipment` credit when salvage > 0; NAV: `structures` bucket + `environmentalQuality.structureConditionCents` | source-verified | Single posting; net NAV basis = salvage |
| Exact source symbols | `engine/perennial-blocks.ts#perennialBlockValueCents`, `#blockStructureId`, `#removeBlock`; `engine/scoring.ts#structureNavBasisCents`, `#structureWriteDownCents`, `#environmentalQualityBreakdown`, `#assembleNav`, `#computeNav`; `engine/machinery.ts#applyStructureConditionWrite` | source-verified | — |

## Complete trace

**Value formula** (`:279-292`): `perennialBlockValueCents = max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`. For 1 acre apple `open_center`: 1,800,000¢. `establishBlock` stores this as the structure's initial `resaleValueCents` at condition 100. No age term anywhere in the formula or in `removeBlock` (PA-03 resolved).

**NAV contribution**: `scoring.ts#structureNavBasisCents` returns `fullResaleValueCents` when stamped, else `resaleValueCents`; `#structureWriteDownCents` returns `round(resale) − round(full)` when a full basis is stamped (0 otherwise, with a full write-off at condition 0). `rawNavSums.structures` sums the basis (`:790-796`) and `rawNavSums.environmentalQuality = quality.totalCents` (`:857`); `assembleNav` adds `structures + environmentalQuality` into NAV total (`:949-971`) with `RAW_HAIRCUTS` at par for holding NAV. Therefore the **net** structure contribution is `full + (resale − full) = resaleValueCents`, including after monthly structure wear (`finance/structure-wear-night.ts`) or storm damage (`applyStructureWeatherDamage → applyStructureConditionWrite`, which stamps `fullResaleValueCents` and recomputes `resaleValueCents = basis × condition/100`). `lat.md/scoring.md:19,23` documents exactly this convergence. The `perennialStands` NAV bucket is for valuation-kind `perennial` crop stands; a pure block field has no `CropStand`, so the block is carried only in `structures` (plus the offsetting quality write-down).

**Removal**: `removeBlock` requires the structure to exist (`UNKNOWN_STRUCTURE` otherwise) and `lienSaleGuard(..., structureId)` to allow the sale (`SALE_REQUIRES_LIEN_RELEASE`, enabling `pay_off_lien`). `carriedSalvageCents = max(0, structure.resaleValueCents)`; `navBasisCents = fullResaleValueCents ?? resaleValueCents`; `sameYearRemovalChargeCents = carriedSalvageCents` only when a block was established and harvested in the same year (impossible for apple). `salvageValueCents = carriedSalvageCents − sameYearRemovalChargeCents`. It posts one `cash` debit / `equipment` credit for that amount when positive, filters out `PERENNIAL-<fieldId>`, appends a bounded field-history row carrying disease pressure for the orchard-replant successor, and sets `lastPerennialRemovalYearIndex`. Result data explicitly reports `removalHaircutCents = navBasisCents − salvageValueCents`.

**PA-02 resolution**: net NAV structure contribution (`resaleValueCents`) equals removal salvage (`resaleValueCents`) for an undamaged block; after wear/storm, NAV `structures` bucket (full) + `environmentalQuality` write-down (resale − full) still equals `resaleValueCents`, which is exactly what removal credits. The `structures` bucket alone showing the gross basis is a documented decomposition, not a mismatch. See [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).

## Failure / recovery

`UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `UNKNOWN_STRUCTURE`, `SALE_REQUIRES_LIEN_RELEASE`, `OWNER_HOURS_EXCEEDED`; all non-destructive. After removal, a second call returns `NO_PERENNIAL_BLOCK`; re-establishment in the same year is refused by `lastPerennialRemovalYearIndex`. A stale structure cannot be double-credited because the structure is removed in the same state transition and the ledger accounts are recomputed from that ledger.
