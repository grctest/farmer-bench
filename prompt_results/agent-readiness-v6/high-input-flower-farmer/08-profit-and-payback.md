# 08 — Profit and payback

## Scope

Reconcile transplants, protected-structure capital, nightly climate energy, irrigation, pollination, labour, cooling, and spoilage against premium bunch revenue; test a second protected cycle and the year boundary; do not claim payback without evidence.

## Audit header

- Seed: `--seed 1` (recorded, not executed)
- Ruleset: `realism_v1`
- Opening: canonical 40-acre Home place lease, two 20-acre zones, $100,000 cash, no protected structure/cooler/apiary
- Horizon: 365 days plus source inspection of the year-boundary reset
- Probe: none; source-verified arithmetic only. No profitability claim is made for an actual run.

## Evidence matrix

| Gate | Result | Source trace | Evidence class |
|---|---|---|---|
| Input costs are charged in live paths | Pass | Transplants post cell cost; protected build posts capital and Night energy; irrigation posts utility energy; pollination uses purchased colonies/contracts; cut labour and PPE post; cooler build/operating and postharvest processing post. | source-verified |
| Enterprise budget reconciles all flower costs | **Fail** | `flowerEnterpriseBudget` cost stack contains only `labour`, `cooler`, `packing`, and `cullLoss`. It omits transplant cost, protected-structure capital, greenhouse/protected nightly energy, irrigation, pollination, flower-cutter capital and postharvest-line cost. See F-10. | source-verified |
| Premium revenue is observable and state-derived | Partial | `flowerEnterpriseBudget` reports `revenueCents` from sales postings, `cullSharePct`, `bunchesOnHand`, cut count and demand headroom. Its margin is therefore incomplete, not a full payback metric. | source-verified |
| Single-year path is technically repeatable | Partial | Final cut removes `cropStand` and writes field history; protected structure, cooler and lines persist; the cut-cycle year reset exists in `advanceFieldCrop` and `flowerCutCycleForYear`. But the expected cut count is not reachable under the calibrated GDD budget (F-06). | source-verified |
| Economic viability at opening scale | **Not established / source arithmetic negative** | See the source-derived capital and unit-economics table below. | source-verified |

## Complete stage trace

| Stage input or revenue | Public tool / engine path | Persisted cost or revenue mechanism | Observation / budget visibility | Exact source symbol | Evidence class |
|---|---|---|---|---|---|
| Transplant cells | `raise_transplants` → `raiseTransplants` | Per-cell cash charge and batch | `manage_greenhouse status`; `transplants` observation; not in flower budget | `src/farmbench/engine/transplants.ts#raiseTransplants` | source-verified |
| Protected structure capital and energy | `build_protected_structure`; `advanceProtectedNight` / `advanceGreenhouseNight` | Structure capital debit; nightly utilities/cash energy | `get_protected_structure_status`; observation `protected`; not in flower budget | `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `#advanceProtectedNight`; `greenhouse-climate.ts#advanceGreenhouseNight` | source-verified |
| Irrigation | `schedule_irrigation` / `schedule_fertigation` → completion | Water-right and electricity settlement; fertilizer inventory consumption | Field water/soil, notices, pending orders; not in flower budget | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`; `engine/crop-operations.ts#applyFertilizerWorkOrder` | source-verified |
| Pollination | `manage_bees` establish/place/contracts; flowering tick | Colony purchase/upkeep and contract fees; yield effect through `canonicalPollinationFactor` | Observation hive/pollination plan; not in flower budget | `src/farmbench/engine/bees.ts#requiredHivesPerAcre`, `#pollinationFactor`; `engine/pollination-crops.ts#CROP_POLLINATION` | source-verified |
| Flower cutting labour / PPE | `harvest_field` completion | Cut labour posting or crew fallback; PPE stock gate; `flowerCutHoursValueFactor` | `flowerEnterpriseBudget` labour line; postings in observation | `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `engine/crop-completion.ts#applyFlowerHarvestCompletion` | source-verified |
| Flower cooler | `build_structure` → `buildFlowerCoolerStructure`; `postFlowerCoolerOperatingCost` | 400,000c capital; daily utilities/storage cost | `flowerEnterpriseBudget` cooler line; observation `flowerCooler` | `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure`, `#flowerCoolerOperatingCostCents` | source-verified |
| Postharvest grading | `build_postharvest_line` / `process_harvest_lot` | Capital, processing labour/energy, value-premium posting | Observation `postharvest`; `flowerEnterpriseBudget` packing line is not the same as the line cost (F-10) | `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `#processHarvestLot` | source-verified |
| Premium bunch revenue | `sell_direct` (`florist_direct`) or `settle_florist_demand` / `settle_specialty_contract` | One-time inventory consumption and cash/crop_sales ledger posting | `flowerEnterpriseBudget.revenueCents`; market standing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `tools/registry/market-channels.ts`; `tools/registry/markets-specialty.ts` | source-verified |
| Spoilage/cull | Night flower decay and shelf-life expiry; `flower_cull` channel | Cull/downgrade and disposal or cull sale | Observation grade/vase life; `flowerEnterpriseBudget.cullLossCents` | `src/farmbench/engine/flower-quality.ts`; `engine/postharvest.ts#advancePostharvestNight`; `flower-enterprise.ts#flowerEnterpriseBudget` | source-verified |

## Source-derived unit economics at the opening field

These calculations are source-derived, not a fixed-seed simulation.

| Item | Published/source value | Arithmetic implication |
|---|---|---|
| Opening field | 40 acres, two 20-acre zones | Whole-field or 20-acre zone harvest is the minimum practical unit. |
| `cut_flowers` target density | 45,000 plants/ac | One acre needs 45,000 viable plants; 40 acres need 1.8 million. |
| Maximum transplant batch | 20,000 cells | 500 plants/ac over 40 acres (1.11% of target); max theoretical yield about 5,333 bunches at 12,000 bunch/ac and quality 1. |
| Flower cutter | 850,000c purchase or 19,000c/month lease; 7-day lead | Required before any flower harvest; not in the flower budget. |
| Irrigation pivot | 12,000,000c, 28-day lead in the catalog | Required to execute irrigation; exceeds opening cash absent borrowing. |
| Protected structure | 1-acre greenhouse, 6,000,000c; 900c/night base energy | On 40 acres, yield factor 1.00875 and frost buffer 0.1 C; 328,500c/year energy at base before mode load. |
| Flower cooler | 400,000c, 2,400-bunch capacity; ~1,710c/day operating at 3.5 C/92.5% RH | Cannot hold a 5,333-bunch batch whole; direct sale is blocked until a cooler-held lot or processed split exists. |
| Flower grading line | 350,000c; 300 kg/day; 12 min/kg at 30c/min | About 131c per 0.8 lb cut-flower bunch at full labour rate; grade is not upgraded (F-04). |
| Cut labour on 40 acres | 12 h/ac = 480h, clamped to 24h, value factor 0.5; `48,000c/ac` fallback | Posted cut labour is about 3,840,000c for a 40-acre cut, before other costs. |
| Pollination | 0.5 hives/ac = 20 hives for 40 acres; 25,000c hive value | 500,000c hive capital; `light` sensitivity caps full-coverage bloom benefit at +3.75% (about +2.25% at 0.8 forage), not enough to recover hive cost at 5,333 bunches. |
| Annual florist demand headroom | 120–480 bunches per crop/year in `settle_florist_demand` | A 5,333-bunch batch does not fit the demand-headroom outlet; the direct florist channel (2,400/day) is the only larger outlet. |

At a base cut-flower reference of 650c/bunch and the 20,000-cell cap, gross revenue for one 5,333-bunch cut is about 3,466,645c. The 40-acre cut-labour line alone is about 3,840,000c before any capital, protected energy, pollination, cooler, grading, or transport cost. Even limiting the harvest to one 20-acre zone leaves approximately 1,920,000c cut labour against the same total batch yield, with a one-time protected/irrigated capital stack of tens of millions of cents. A second cycle cannot fix a first-cycle structural loss; it only repeats it.

## Findings

- **F-10 (Medium):** the flower enterprise budget reports a margin that excludes the largest high-input costs, so it can show a misleading positive result even when the full capital and input stack is negative.
- **F-11 (Medium):** `get_profit_levers` does not surface the irrigation, transplant, flower-cooler, or apiary-establishment bootstrap path; the agent discovers those only through the raw tool surface or failure hints.

## Repeatability and year boundary

Source inspection shows:

- `applyFlowerHarvestCompletion` removes the stand on the final expected cut and writes field history; `advanceFieldCrop` renews `flowerCutting` at `day === 365, phase === night`.
- Protected structure, cooler, postharvest lines and apiary records persist across years; a second protected cycle is structurally possible if the field is replanted.
- No fixed-seed run was performed, so second-cycle persistence and terminal scoring are **not runtime-probed**. Given F-02, F-03, F-06 and F-10, a second cycle does not turn the opening-scale capital mismatch into a demonstrated payback.

## Stage verdict

**Economic viability not established; source arithmetic negative — source-verified.** The loop has the necessary automations, but the capital stack and actual bundled input scale do not reconcile. Do not claim payback without a fixed-seed run and a working scale path.
