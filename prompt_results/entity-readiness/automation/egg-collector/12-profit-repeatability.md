# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** (runtime), with a **negative source-derived economic result** at the 200-head minimum - evidence class **source-verified** arithmetic on **committed-artifact** catalog constants; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All purchase/rule/service/status/sale tools are registered. |
| Reachable | PASS | Gates admit a 200-head layer flock with cash. |
| Executed | PASS | The Night effect mutates real state (stage 5). |
| Effective | PASS | The lot, wear and service are consequential. |
| Observable and recoverable | PASS | Stage 9. |
| Settled and durable | PASS | Stage 10 plus the invariant hub below. |
| Repeatable and economical | NOT VERIFIED / NEGATIVE | No fixed-seed run executed; the arithmetic below shows the upkeep exceeds the modelled value at 200 head. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `buy_automation`, `set_automation`, `service_automation`, `sell_automation`, `get_automation_status`, `get_power_status`, `report_grid_outage`, `sell_product`, `perform_species_chore`. |
| Registration/availability | `operationsToolEntries`, livestock groups; phases as documented per stage. |
| Handler | `operations.ts`; `performSpeciesChore`; `sellLivestockProduct`. |
| Engine mutation | `buyAutomationAsset`, `runNightAutomations`, `autoEggCollection`, `useAutomationAsset`, `serviceAutomationAsset`, `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`, `sellAutomationAsset`. |
| Scheduler/Night caller | `createSchedulerSystem` -> `runNightAutomations`; `advanceSpeciesChoresNight` for floor eggs and cold chain. |
| Persisted state/invariants | `assertStateInvariants` composes `assertLeverageState` (assets, power), `assertAdvancedSystemsState` (rules), `assertAutomationAndAnimalSeams` (`lastAutomationNight`), livestock and inventory checks. It does not validate `lastMaintenanceYearIndex`, install dates, asset-id uniqueness or rule↔asset kind consistency. |
| Observation | Stages 9-10. |
| Ledger/NAV settlement | Stages 5-10. |
| Exact source symbol | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`; the automation symbols above. |
| Evidence class | **source-verified**; egg price and lay rate **committed-artifact**; no **runtime-probed** claim. |

## Fixed-scenario reconciliation (200-head flock, 365 days)

Inputs: layer lay rate 0.85 eggs/head/day and egg base price 320c/dozen (catalog, committed-artifact); `AUTO_EGG_DOZENS_PER_HEAD = 0.08`; `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800`; repair 2,000c per condition point; annual fee 200,000c; manual `collect_eggs` chore 700c/day.

| Line | Cents per year | Basis |
|---|---:|---|
| Eggs accrued (200 × 0.85 × 365 = 62,050 eggs = 5,170.8 dozen) | 1,654,667 | value at 320c/dozen - produced with or without the collector |
| Egg cap (192/night) vs lay (~170/night) | - | the lay rate binds, the collector gathers the real production |
| Annual maintenance fee | -200,000 | `chargeAutomationAnnualMaintenance`, day 1 Night |
| Wear repair (365 points × 2,000c) | -730,000 | `automationRepairCostCents`, condition 100→0 over 365 executed nights |
| Residual-labour charge (0.5 h × 1,800c × 365) | -328,500 | `chargeAutomationLabourNight` |
| Power on the grid | 0 | no per-kWh grid charge; outage fuel is sized by generator kW |
| **Automated upkeep** | **-1,258,500** | sum of the three cost lines |
| Capacity value of net 0.75 h/day at 1,800c/h | +492,750 | `automationLabourHoursForState` -> `overheadReserveHoursForState`; notional, only worth it if the hours are used |
| **Automated upkeep minus capacity value** | **-765,750** | before capital |
| Manual alternative (`collect_eggs` 700c × 365) | -255,500 | same eggs, one call per day, no capital |
| **Automation increment vs manual** | **-1,003,000/yr** | capacity value not included; break-even needs > 3,664c per saved hour |
| Capital | -3,200,000 | recovered only as NAV/resale; 0.6 forced haircut |

Attributing the egg revenue to the collector (which is not incremental - the manual chore captures the same eggs) gives 1,654,667 - 1,258,500 = +396,167c/yr, an 8.1-year payback on 3.2M before any labour value. The minimum scale of 200 head is therefore a purchase the agent may rationally refuse; at larger flocks the per-head revenue grows while the upkeep stays fixed, so the entity is scale-dependent rather than uniformly viable. The 2 kW load and generator fuel add no line here because grid energy is unbilled and outage fuel is charged by generator capacity, not by this load.

## Invariants and repeatability

- The Night effect maintains herd and lot validity: `productUnits` is floored at zero, the lot quantity is a positive integer, the ledger balances (inventory debit = livestock_sales credit), and cash is untouched by the collection.
- Condition stays within 0..100 (invariant), the asset count within the cap, and rules keep unique ids and known kinds.
- Second season: the run clock rolls day 365 Night -> `yearIndex + 1`, day 1 morning (`advancePhase`); the asset, its condition, `lastMaintenanceYearIndex` and the bound rule are carried in farm state, and the day-1 Night re-arms the annual charge. No runtime run was executed to demonstrate it; this is the state-model reading.
- A second collector linked to a different herd is allowed (duplicate gate compares `linkedId`), each with its own `AUTO-EGG-<herd>` lot and its own wear.

## Result

- **Technical support:** yes in source - the full loop (identity, purchase gate, rule binding, powered Night execution, real egg lot, wear/service, observation, NAV/resale, persistence) is traceable to exact symbols; no runtime path was probed.
- **Economic result:** not established and negative at the minimum scale on source arithmetic; the collector is dominated by the manual chore unless saved hours are worth more than ~3,664c/h, and the 200,000c published maintenance understates the operating upkeep by 4.65x.

## Findings

- [EC-F2 (Medium)](findings-and-fixes.md#ec-f2).
- [EC-F3 (Medium)](findings-and-fixes.md#ec-f3).

Back to the [pack index](README.md).
