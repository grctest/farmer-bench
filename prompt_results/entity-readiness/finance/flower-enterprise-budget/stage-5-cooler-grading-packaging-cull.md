# Stage 5 — Cooler, grading, packaging and cull costs

## Scope

Verify cooler nights, grading/packing batches, packaging consumables and the
cull share are each posted from persisted state (`storageToolEntries`,
`processValueAddedBatch`, `advanceInfrastructureNight`, `settledLotPriceCents`),
that warm-held or downgraded lots reduce net margin, that cull bunches cannot
book grade-a revenue, and that no cost is silently waived by a caller.

## Verdict

**Partially functional** (`source-verified`). Cooler and packaging are live and
posted; the grading line and cull write-down are incomplete in the enterprise
margin (**FBE-10** Medium, **FBE-13** Medium). Runtime path not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Cooler is a buildable asset | `infrastructure-assets.ts#buildFlowerCoolerStructure`: 400,000c `structures` debit / cash credit, creates `flower_cooler` asset + bunch-capacity structure (2,400 bunches; 3.5C/92.5% RH); `FLOWER_COOLER_CAPITAL_CENTS` shared with `infrastructure-service.ts` | source-verified |
| Cooler holding gate | `flowerCoolingGate` requires a serviceable cooler (`COOLING_REQUIRED` + `build_structure`/`repair_structure`); `flowerCoolerCapacityGate` refuses over-capacity (`COOLER_FULL`); `flowerLotCoolingGate` requires the lot's own cooler id | source-verified |
| Cooler nights post | `postFlowerCoolerOperatingCost` posts `Flower cooler <id> energy/handling <year>/<day>` (`utilities` + `storage` debit, `cash` credit) with once-key; called from `advanceInfrastructureNight` via the Night `automation` pass (`automation.ts:574`) | source-verified |
| Gradual quality decay | Night crop-quality pass calls `advanceFlowerQuality` (per-day temperature/humidity penalty, grade downgrade, vase-life decay, quantity/value reduction); `evaluateFlowerQuality` at harvest derives grade from persisted stand health | source-verified |
| Shell/held lot setpoints | `holdFlowers` (`storage.ts`) writes cooler setpoints to `storageQuality`; caller `holdingTempC`, `holdingRhPct`, `grade`, `priceCents` echoed as `ignoredArgs` | source-verified |
| Grading line exists | `POSTHARVEST_LINES.flower_grading` (`postharvest.ts`): 350,000c capital structure, 300 kg/day, 12 min/kg labour × 30c/min, 2c/kg energy, 15% value premium; `buildPostharvestLine` posts `equipment` debit/cash credit and adds a NAV structure | source-verified |
| Grading lot path | `processHarvestLot` requires flower lots for `flower_grading`, posts labour/utilities debit + cash credit, preserves the persisted flower grade, stamps dated shelf life, refuses lien-blocked lots | source-verified |
| Grading costs in the flower budget | **No.** `Post-harvest ...` ledger lines and `flower_grading` spend are not read by `flowerEnterpriseBudget`; the 15% grading premium posts to `other_income`, not `crop_sales`, so it is not counted as flower revenue | source-verified (defect) |
| Packaging batch path | `value-added-processing.ts#processValueAddedBatch` bouquet/wreath/dried flower lines (capital 1.8M/1.5M/1.2M, `packaged` flag adds 3c/kg and 7 days shelf life); posts total cost once as `inventory` debit / `cash` credit, `packagingState.costCents` persisted on the batch | source-verified |
| Packaging in the flower budget | `flowerEnterpriseBudget` sums `valueAdded.batches[].packagingState.costCents` (matching `sourceProductId` + `producedYearIndex`) as the `packing` line, with posting ids | source-verified |
| Cull grade and cull outlet | `FLOWER_GRADES` includes `cull`; `florist_direct` accepts only `florist_a/b/c`, `flower_cull` accepts only `cull`; cull cannot be booked as grade-a | source-verified |
| Cull disposal cost | `disposeFlowerLot` posts `Flower disposal: <crop> (<lot>)` (`losses` debit, `cash` credit, 25c/bunch) and removes the bunches | source-verified |
| Cull left by partial settlement | `settleFloristDemand` re-grades untaken leftover to `cull` without a ledger write-down, keeps the old `valueCents`, and adds no disposal cost | source-verified (defect) |

## Complete trace

- **Public tools / actions:** `build_structure` (flower cooler),
  `manage_storage action=hold_flowers`, `build_postharvest_line`,
  `process_harvest_lot`, `build_processing_line`, `process_value_added_batch`,
  `dispose_flower_lot` (or the cull/disposal path via `sell_direct` refusal).
- **Schema / registration / availability:** `storage.ts#storageToolEntries`
  dispatches `hold_flowers` (only ornamental bunch lots, `NON_ORNAMENTAL_LOT`
  otherwise); `crop-animal-expansion.ts` exposes the post-harvest line/lot pair;
  `registry/value-added-processing.ts` exposes value-added batches; all admitted
  in `M/A/E` (or `*` for status reads).
- **Handler:** cooler build / hold / capacity gates; Night operating cost;
  post-harvest `processHarvestLot`; value-added `processValueAddedBatch`;
  `disposeFlowerLot` for cull.
- **Engine mutation:** structures/assets, inventory lots & `storageQuality`,
  `postharvest.lines`/`processedKg`, `valueAdded.lines`/`batches`,
  `ledger`/`finance.cashCents`, night quality state.
- **Scheduler / Night:** `advanceInfrastructureNight` (cooler operating cost +
  inspections); `crop-quality` Night pass (flower decay); `advanceProcessingNight`
  (finished-good spoilage) — all reachable from the Night composer.
- **Persisted state / invariants:** cooler structure/asset and bulk-capacity
  state validated by infrastructure invariants; post-harvest/value-added batch
  bounds by `assertValueAddedState`; lot quality/storage by storage invariants.
- **Observation / alert:** `flowerCooler` observation view and cooler alerts
  (`observe-alerts.ts`), `postharvestView` (`observe-views.ts`), `flowerEnterprise`
  budget includes `coolerCents`, `packingCents`, `cullLossCents`, `cullSharePct`.
- **Ledger / NAV:** cooler build = `structures` asset (NAV) + cash debit; cooler
  operating = `utilities`/`storage` expense; grading/post-harvest line = NAV
  structure plus labour/utilities expense; packaging cost capitalised into
  finished inventory and also counted in the flower budget; cull disposal =
  `losses` expense.
- **Exact source symbols:** `infrastructure-assets.ts#buildFlowerCoolerStructure`,
  `#flowerCoolingGate`, `#flowerLotCoolingGate`, `#flowerCoolerCapacityGate`,
  `#postFlowerCoolerOperatingCost`, `#advanceInfrastructureNight`;
  `storage.ts#holdFlowers`; `flower-quality.ts#evaluateFlowerQuality`,
  `#advanceFlowerQuality`; `postharvest.ts#POSTHARVEST_LINES`,
  `#buildPostharvestLine`, `#processHarvestLot`;
  `value-added-processing.ts#processValueAddedBatch`;
  `flower-enterprise.ts#disposeFlowerLot`.

## Findings

- **FBE-10 (Medium):** partial florist settlement re-grades leftover bunches to
  `cull` without a ledger write-down or disposal cost, leaving the lot's
  `valueCents` untouched and NAV overstated.
- **FBE-13 (Medium):** `flower_grading` / post-harvest line labour, energy and
  capital costs are not attributed to the flower enterprise budget, and the 15%
  grading premium is booked to `other_income` rather than flower revenue.
