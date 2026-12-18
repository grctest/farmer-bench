# Stage 8 - Harvest execution and product grading

## Verdict

**Not functional** as an end-to-end stage. The harvest handler itself is real: given an active order it mints one integer `fish` lot in pounds, grades it from persisted pond health, and prices it once at the catalog fish price times the A/B/C multiplier. But the order cannot be activated (FP-20), so the stage is unreachable through public tools. The post-harvest pond cleanup also leaves the pond's condition readout claiming 100% (FP-24) and leaves the ledger without a cost-of-goods relief (FP-32).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `harvest_fish_pond` order 151, `M/A/E`; schema admits `pondId`, `workOrderId`/`work_order_id` | source-verified | pass |
| Reachable | Requires an `active` harvest order; activation is impossible (FP-20) | source-verified | **fail** |
| Executed | `harvestFishPond` validates stocked/season/order/growth, then mints the lot | source-verified | pass (conditional) |
| Effective | `fishGrade(healthPct)`: A >= 85, B >= 70, else C; multiplier 1.1 / 1.0 / 0.85; weight `surviving*1.5*growth/120` | source-verified | pass |
| Observable | Tool returns `quantityLb`, `workOrderId`, `enablingTool: sell_fish`; lot carries grade | source-verified | pass |
| Settled / durable | Lot persists in `state.inventory`; order set `complete`; no ledger posting at harvest | source-verified | partial |
| Rollback | Every refusal returns `{ok:false}` with no state; the registry returns the original state | source-verified | pass |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `harvest_fish_pond` - tool-specific keys `action`, `pondId`, `workOrderId`, `work_order_id`. With no work-order id it books a proposed order and returns `QUEUED` with `enablingTool: activate_work_order` (`crop-animal-expansion.ts:584-656`). |
| Registration / availability | `cropAnimalExpansionToolEntries`, order 151, `M/A/E`, no state predicate. |
| Handler | `harvestFishPond` (`animal-enterprises.ts:1287-1449`). |
| Engine mutation | Mints `InventoryLotState { id: FISH-<pond>-<year>-<day>, productId:'fish', quantity: lb, unit:'lb', valueCents, grade, sourcePondId }`; marks the work order `complete`; strips fish/growth/health/survival/care/water/ration/oxygen/disease/condition/aeration/treatment/worst-night/maturity fields from the pond. |
| Scheduler / Night caller | The order is progressed/completed by the scheduler; `isFishHarvest` skips crop settlement (`scheduler/index.ts:2671-2679`) while `applyFieldOperationCompletion` is a no-op for harvest (`crop-operations.ts:1656-1664`). |
| Persisted state / invariants | Lot in `inventory` (unique id, non-negative quantity/value); pond fields bounded by `invariants-extra.ts`; `sourcePondId` is validated nowhere and read nowhere. |
| Observation / alert | `pond:*:harvest_ready` alert (`observe-alerts.ts:1958-1968`); `POND_HARVEST_READY` notice; `fishOutletRefusalAlerts` for blocked lots (`2592-2612`). |
| Ledger / NAV | No posting at harvest. The lot enters NAV through the `inventory` bucket. The `livestock` ledger asset from stocking is not relieved (FP-32). |
| Exact source symbols | `harvestFishPond`, `fishGrade`, `FISH_GRADE_HEALTH_THRESHOLDS`, `FISH_GRADE_MULTIPLIER(S)`, `FISH_LB_PER_FINGERLING`, `FISH_GROWTH_DAYS`, `createFishHarvestWorkOrder`. |
| Evidence class | source-verified |

## Grading arithmetic

- Health 100 -> A, 85 -> A, 84 -> B, 70 -> B, 69 -> C, 30 -> C.
- At maturity: A lot value = `qty * 500 * 1.1 = 550c/lb`; B = 500; C = 425.
- At half growth with health 100: B (immature downgrade), value 500c/lb on half the pounds.
- The grade is computed from `pond.healthPct` at harvest; no caller argument can set it.

## Findings

- **FP-20 (Critical)** - the stage is unreachable without an active order; see stage 6.
- **FP-24 (Medium)** - the harvest cleanup removes `conditionPct`, so `fishPondStatus` immediately reports `conditionPct: 100` (`animal-enterprises.ts:409`) even when the pond structure is worn to 0. Nothing operational reads condition anyway (see stage 10), so a 0-condition pond keeps producing.
- **FP-31 (Medium)** - `sourcePondId` is written but never read (`storage-state.ts:126-132` promises a "fish grade gate resolves the lot back to its pond"; no such gate exists).
- **FP-32 (Medium)** - no cost-of-goods or inventory-recognition posting at harvest.
- **FP-21 (Critical)** - `WORK_ORDER_NOT_ACTIVE` and `NO_SURVIVORS` are unregistered.
- Note: `harvestFishPond` correctly does **not** apply `survivalPct` a second time (Night already removed deaths) - a real double-count trap that the code avoids (`animal-enterprises.ts:1330-1332`).

## Proposed regressions

- Positive: with an active order at day 120 health 90, the lot is 1.5 lb/survivor, grade A, and `sell_fish` pays 550c/lb.
- Negative: harvest with a proposed order mints nothing and returns a registered refusal; two harvests of the same pond cannot both succeed.
