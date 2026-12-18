# Stage 4 — Hand cutting (harvest, owner hours, per-cut cost, fatigue, unique lot ids)

**Verdict: Partially functional.** Evidence class: **source-verified**. Seed/ruleset/opening scenario/active domains: N/A (no run). Horizon: 365 days / 4 phases / 1,460 ticks. Runtime behavior **not re-probed**.

## Public tools and exact surface

| Tool / action | Phase | Domain | Registration | Availability predicate | Evidence |
|---|---|---|---|---|---|
| `harvest_field` (whole field) | M/A/E | `field_work` | `field-work.ts:646` | cut window re-checked at completion (`flowerStandHarvestReady`) | source-verified |
| `harvest_field` with `zoneId`/`zones[]` | M/A/E | `field_work` | `field-work.ts:646` → `registry-work-order-harvest.ts#createZonedHarvestWorkOrder:675` | zone acreage tolerance | source-verified |
| `start_work_order operation:'cut_flowers'` | M/A/E | `scheduler` | `scheduler.ts:342`; `cut_flowers` in `WORK_ORDER_OPERATIONS` (`work-orders.ts`) | resources/capacity | source-verified |
| `activate_work_order`, `get_action_capacity` | M/A/E | `scheduler` | `scheduler.ts:388`, `:194` | resource binding | source-verified |

`TOOL_ARG_KEYS_BY_NAME#harvest_field` (`input-schema-fallbacks.ts:374`) admits the handler keys; `normalizeToolArgKeys`/`validateToolArgs`/`invokeTool` normalize and validate (source-verified).

## Evidence matrix

| Gate | Source evidence | Result |
|---|---|---|
| **Exposed** | one `harvest_field` entry; zone args admitted; aliases normalized | Pass |
| **Reachable** | `flowerStandHarvestReady` (`flower-contract.ts:130-142`) requires `flowering` stage, inside a catalog cut window, cuts < expected; re-checked at completion (`crop-completion.ts:1402-1412`); **but** `flowerCoolingGate` must pass (MI-10) | Partial |
| **Executed** | `applyFlowerHarvestCompletion` (`crop-completion.ts:1380`) mints `FL-<order.id>`, applies `postFlowerCutLabour`, posts labour line, writes field history | Pass |
| **Effective** | `HAND_HARVEST_LABOUR.cut_flowers` = 4 crew / 12 h/ac / 48,000c/ac (`capacity.ts:183-189`); `flowerCutHoursForAcres` = 12 h/ac (`labor.ts:19-22`); value haircut `flowerCutHoursValueFactor` (`:207-214`) | Pass |
| **Observable/recoverable** | cut-window/fatigue refusals name `hire_worker`, `buy_ppe`; notices persist with unique ids | Pass |
| **Settled/durable** | labour `labor`/`cash` ledger line (MI-04 resolved), `harvestSummaries` upsert keyed `field:crop:year`, unique lot ids | Pass |
| **Repeatable** | whole-field lot id `FL-<order.id>` is unique per work order; zoned lot `L-<field>-<zone>-<crop>-Y<year>-cutN` (`crop-zones.ts:1391-1392`); cut counter persisted (`flowerCuttingState`) | Pass |
| **Owner-only feasibility** | `postFlowerCutLabour` requires an employed hand; `ownerCrewFallback` still needs `crewEmployed` (`crop-completion.ts:1509-1518`) | **Fail (MI-13)** |

## Complete trace

- **Handler → engine mutation:** `harvest_field` books the work order; `runScheduler` dispatches with bound operator/machine; `applyCropWorkOrderCompletion` routes flower crops to `applyFlowerHarvestCompletion` (`crop-completion.ts:1380`).
- **Quality/quantity:** `harvestQualityOverlay` → `evaluateFlowerQuality` grade; `biologicalYield`/`quality.quantityFactor` × acres → integer bunches; `flowerBunchesToPounds` for nutrient/residue/cooling only; base lot `FL-<order.id>` with `unit: 'bunch'`, null moisture/test weight (`:1562-1612`).
- **Labour and cost:** `postFlowerCutLabour` (`labor.ts:253-361`) keys `cropId:year:cut[:scope]`, checks an employed worker, `cut_gloves` PPE, 12 h/ac hours and the 1.5× daily shift cap, then records operator hours and a `payCents` posting. When no worker posts, `crop-completion.ts:1684-1705` posts `labor`/`cash` for `cutLabourCents = 48,000 × acres / max(0.5, bookedHoursFactor)`. Owner hours themselves are unpriced (`labor.ts:513`, `OWNER_LABOR_COST_CENTS_PER_HOUR = 0`); the acre-rate labour line is the real cash cost (source-verified).
- **Fatigue:** `updateWorkerDay` + `withinOperatorDailyShiftCap` + `recordOperatorHoursWorked`; a repeat cut on the same day can be refused `OPERATOR_EXHAUSTED`, recovering via another hand or a later day (source-verified).
- **Repeat-cut reset:** non-final cut resets stand to `planted` with zero GDD and quality restored to 1, increments `cutsThisYear` (`crop-completion.ts:1626-1643`); zoned path mirrors this (`crop-zones.ts:1451-1458`); `assertFlowerCutRolloverReplay` pins day-365/730 replay (`crops.md:152`).
- **Ledger/NAV:** labour debit/cash credit once per cut; harvest summary `revenueCents - costCents`; growing-crop NAV multiplied by remaining cuts (`scoring.md:21`).
- **Cooler gate:** whole-field completion queues the order with `pausedReason: COOLING_REQUIRED` when no serviceable cooler (`crop-completion.ts:1459-1492`) — MI-10. Zoned completion skips that gate — MI-11.

**Finding:** MI-13 (Medium) — owner-only hand-cut blocked; see `findings-and-fixes.md`. MI-10/MI-11 are recorded at stages 6–7.
