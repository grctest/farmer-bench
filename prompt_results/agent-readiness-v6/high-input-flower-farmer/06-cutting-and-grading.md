# 06 — Premium cutting and grading

## Scope

Repeated `harvest_field` cuts, `build_postharvest_line`, and `process_harvest_lot`; premium grade minting, stem-to-bunch units, per-day capacity, cooling energy and `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`.

## Audit header

- Seed: `--seed 1` (recorded, not executed)
- Ruleset: `realism_v1`
- Opening: 40-acre field, two 20-acre zones; no flower cutter, flower cooler, or postharvest line
- Horizon: 365 days
- Probe: none; source-verified only

## Evidence matrix

| Gate | Result | Source trace | Evidence class |
|---|---|---|---|
| Exposed | Pass | `harvest_field` is an admitted `field_work/*` tool; `build_postharvest_line` and `process_harvest_lot` are admitted `field_work/M/A/E` tools in `cropAnimalExpansionToolEntries`, no placeholder. | source-verified |
| Reachable | Partial | Reaching a flower cut requires the crop to be at `flowering`, inside a catalog cut window, below `expectedCutsPerYear`, a bound flower-scoped cutter (`flower_cutter`) and a serviceable flower cooler. On the opening 40-acre field, crop scale and cooler capacity are mismatched (F-02, F-07). | source-verified |
| Executed | Pass in source | `harvest_field` → `createHarvestWorkOrder` → zoned fan-out → scheduler completion; `applyFlowerHarvestCompletion` mints a bunch lot, consumes cut cycle, charges cut labour/PPE, and queues if the cooler is missing. `build_postharvest_line` and `process_harvest_lot` call real engine mutations. | source-verified / not re-probed |
| Effective | Partial | Cut windows and per-year counters are persisted; `POSTHARVEST_GRADED_SHELF_LIFE_DAYS=7` is applied. The flower grading line does not upgrade the persisted flower grade (F-04). The advertised 4/3 cuts per year exceed the calibrated GDD budget (F-06). | source-verified |
| Observable | Pass | `get_field_status` shows cut counters and `gddToNextCut`; observation exposes postharvest line capacity, graded lots, shelf life and flower enterprise budget; cooler alerts are exposed. | source-verified |
| Settled and durable | Pass | Flower lots are bunch-unit inventory; cut labour and cooler use are settled; `assertHistoryAndGradedLots` validates history/graded-lot shape; `assertExpansionState` validates postharvest line caps. | source-verified |

## Complete stage trace

| Public tool/action | Schema / registration | Availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `harvest_field` | `field-work.ts`; phase `*`; admitted; input schema includes zone scope, header/machine/operator options and frost override | Needs a stand at harvest readiness, a valid field/zone; flower harvest also requires a flower-scoped cutter | `createHarvestWorkOrder` / `createZonedHarvestWorkOrder`; `planHarvestFanout` calls `isZoneHarvestReady`; `flowerStandHarvestReady` enforces stage/windows/cuts. Completion calls `applyFlowerHarvestCompletion` (whole-field) or zone commit for zoned harvest. | Scheduler completes the order and runs `applyCropWorkOrderCompletion`; Night `advanceStoredCropQuality` and `advancePostharvestNight` decay stored flowers | `field.cropStand.flowerCutting.cutsThisYear`, `gddAccrued`, `stage`, final-cut crop removal, inventory bunches, work-order status and `harvestSummaries` persist | Field `flowerCutting`, cooler alerts, work-order status; `harvestSummaries`/observation | Labor credit/cash debit; cut PPE; cooler energy/handling posted at Night by `postFlowerCoolerOperatingCost`; bunch inventory value enters NAV | `src/farmbench/tools/registry/field-work.ts` (`harvest_field`); `tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder`; `engine/flower-contract.ts#flowerHarvestReady`; `engine/crop-completion.ts#applyFlowerHarvestCompletion`; `engine/crop-completion-harvest.ts` | source-verified |
| `build_postharvest_line` | `cropAnimalExpansionToolEntries`; phase `M/A/E`; generated schema admits `kind` / `lineKind`; capital + line cap | Needs cash and an unoccupied line slot | `buildPostharvestLine` appends a `flower_grading` line (300 kg/day; 12 min/kg; 30c/min; 2c/kg energy) and posts capital | Night/postharvest completion uses the day-keyed capacity; no automatic execution | `extendedSystems.postharvest.lines`; `assertExpansionState` validates max lines and finite condition | Observation `postharvest.lines` shows capacity and remaining kg; `get_postharvest_status` reads it | Structure/equipment ledger debit and cash credit at build; processing posts labour/energy at use | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`, `#buildPostharvestLine`, `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | source-verified |
| `process_harvest_lot` | `cropAnimalExpansionToolEntries`; phase `M/A/E`; generated schema admits `line_id` / `lotId`; `flower_grading` requires a flower lot | Requires matching line and raw inventory; capacity is per day; no guarantee that a flower grading line is serviceable in this stage | `processHarvestLot` computes kept quantity, capacity/day and value, creates a graded lot with 7-day shelf life, consumes raw quantity, and posts processing labour/energy plus a value premium | Postharvest Night decays graded lots and applies shelf-life expiry; agronomy Night also decays flower quality | New lot is `graded` with `gradedAtDay`, `gradedShelfLifeDays=7`, value and storage quality; `assertHistoryAndGradedLots` validates graded-lot fields | Observation `postharvest.gradedLots` shows grade, age, shelf life, quantity, value and `enablingTool: sell_direct`; cooler alerts show capacity | Processing labour and energy are debited/cash credited; a book-value premium is posted as inventory/other income | `src/farmbench/engine/postharvest.ts#processHarvestLot` | source-verified |

## Source-derived lifecycle and grading limits

### Cut cadence versus calibrated GDD

- `cut_flowers` has `expected_cuts_per_year = 4`, `gdd.to_maturity_c_days = 650` (`basis: per_cut`), and cut windows on June 1–20, July 1–20, August 1–20 and September 1–20.
- `sunflower_flowers` has `expected_cuts_per_year = 3`, `gdd = 720` per cut, and windows on July 5–25, August 5–25 and September 5–25.
- `src/farmbench/engine/phenology.ts#CALIBRATED_DAILY_GDD` is 12 GDD/day. Four cut-flower cuts require 2,600 GDD (about 217 days at the calibrated rate) against a 112-day window; three sunflower cuts require 2,160 GDD (about 180 days) against an 83-day window.
- This does not prove that a specific seed cannot produce extra GDD, but it proves that the catalog's own calibrated projection cannot reach the advertised cut count. This is F-06.

### Flower grading does not mint a new grade

- The `flower_grading` line advertises `grade: "florist_a"` and `valuePremiumPct: 15`.
- In `processHarvestLot`, a flower lot preserves `lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? "florist_c"`; the line's grade is not assigned. A `florist_b` lot stays `florist_b`.
- The direct florist channel sets `bookValueIsCostBasisOnly` because its `price_premium_pct` is 18%; `settledLotPriceCents` then pays the grade-adjusted market quote and cannot pay above it. The 15% book-value uplift therefore cannot increase cash at that outlet. At 300 kg/day and 12 min/kg, the line's $30/min labour is about 131c per 0.8 lb cut-flower bunch, before packing/energy, while the grade remains unchanged. This is F-04.

## Stage findings

- **F-04 (High):** the flower grading line does not change the persisted grade; its book-value premium does not reliably reach cash at the premium florist outlets, while it incurs material labour/energy cost.
- **F-06 (High):** the expected 4-cut/3-cut lifecycle is not reachable at the engine's calibrated 12 GDD/day basis within the catalog cut windows.
- **F-07 (High):** a normal 20,000-cell flower harvest produces about 5,333 bunches, but the only flower cooler holds 2,400 and `hold_flowers` is all-or-nothing; without the grading-line split workaround, the lot cannot be held or sold.
- F-02 and F-07 jointly mean the high-input batch scale cannot be fished through the advertised cut/cool/sell sequence on the opening field.

## Stage verdict

**Partially functional — source-verified.** The harvest, flower-cycle, postharvest line and shelf-life mechanics are present, but premium grade minting is not implemented for flowers, and the cut cadence and capacity limits conflict with the catalog's own numbers.
