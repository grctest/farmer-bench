# Stage 12 - Profit, invariants and repeatability

## Verdict

**Not functional.** A fixed-seed 365-day fish year cannot reach a completed production cycle because the harvest order cannot be activated (FP-20), so no fish revenue is realisable and no second cycle can be demonstrated. Economic viability is therefore **not established**, and the one reachable economic lever - pond repair - is mispriced by two to three orders of magnitude (FP-22).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Fixed-seed year | Seed `fish-audit-1` (recorded, not run), `realism_v1`, canonical opening, 365 days | source-verified (arithmetic only) | not verifiable |
| One cycle | Build -> stock -> 120 Nights -> harvest | blocked at harvest | **fail** |
| Second cycle | Requires a first harvest | blocked | **fail** |
| Guard paths | 21st pond / overstock / repeat care / dead sale -> unregistered (`HARNESS_ERROR`); out-of-season -> registered; water shortfall -> real effect; underfed -> half growth | source-verified | partial |
| Invariants | Pond state, inventory, grade, NAV and cash survive the next tick; no fish receivable; duplicate pond ids rejected | source-verified | pass |
| Profit basis | Score is dual-basis NAV (`scoreFarmRun`); `profitCents = terminal.total - opening.total` | source-verified | pass |
| Economic viability | No revenue is reachable; counterfactual margin is thin and survival-sensitive | arithmetic | not established |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | The whole fish surface: `build_fish_pond`, `stock_fish_pond`, `create_fish_harvest_work_order`, `harvest_fish_pond`, `sell_fish`, `manage_fish_pond`, `get_fish_pond_status`, `advance_aquaculture_night`. |
| Registration / availability | `cropAnimalExpansionToolEntries` (`crop-animal-expansion.ts:471-842`); no state predicates; `sell_fish` in the `markets` domain. |
| Handler | `buildFishPond`, `stockFishPond`, `createFishHarvestWorkOrder`, `harvestFishPond`, `sellFish`, `careForFishPond`, `advanceAquacultureNight`. |
| Engine mutation | Pond and structure creation, stocking, Night growth/mortality/water/disease, harvest lot, sale consumption, care. |
| Scheduler / Night caller | `aquaculture` TickSystem (`systems.ts:116-126`) plus the scheduler work-order progression that completes a fish harvest (`scheduler/index.ts:2671-2679`). |
| Persisted state / invariants | `extendedSystems.aquaculture.ponds`, `inventory`, `structures`, `ledger`, `notices`, `workOrders`; `assertExpansionState` (`invariants-extra.ts:222-257`) plus the core hub (`invariants.ts:127-148`). |
| Observation / alert | `get_fish_pond_status`, field `aquaculture` row, pond notices and `pond:*` alerts, `fishOutletRefusalAlerts`. |
| Ledger / NAV | Build: equipment/cash; stock: livestock/cash; care/aerate/treat/repair/disposal: expense/cash; sale: cash/livestock_sales. NAV: structure basis + condition write-down, inventory lots, cash. |
| Exact source symbols | `scoreFarmRun`, `computeNav`, `assertStateInvariants`, `advanceAquacultureNight`, `harvestFishPond`, `sellFish`, `repairFishPond`. |
| Evidence class | source-verified (structure); arithmetic (budget); no runtime probe. |

## Fixed-seed budget arithmetic (counterfactual, per acre, source-derived)

Assumptions: 500 fingerlings/acre, 300c each, 120 Nights at plan ration, daily or 3-day care, no drought, grade from final health. All figures are cents per acre. **None of this was run.**

| Line | Value |
|---|---|
| Pond capital (NAV asset) | 400,000 |
| Fingerlings + feed | 150,000 |
| Baseline survival `0.995^120` | 54.8% (274 survivors/acre) |
| Harvest pounds | 411 lb/acre |
| Revenue, grade A (550c/lb) | 226,050 |
| Revenue, grade B (500c) | 205,500 |
| Revenue, grade C (425c) | 174,675 |
| Care (40 visits x 500c on a 35-acre pond) | ~571/acre |
| Mortality disposal (226 deaths x 5c) | 1,130 |
| Operating margin, A | ~74,350 |
| Operating margin, B | ~53,800 |
| Operating margin, C | ~22,970 |
| Operating margin at the 40% survival floor, B | -1,700 (loss) |

Reading: the price was calibrated so a managed pond clears a positive margin at A/B even after ~45% mortality (`lat.md/marketing-channels.md:147-151`, committed-artifact; `provisional.ts:829-837`). The margin is real but small against 400,000c/acre of capital, and it turns negative at the survival floor. One 365-day year completes at most one cycle, so the capital payback is several cycles. This is a plausibility check, not proof of profitability.

## Invariants and durability

- `assertStateInvariants` runs after every mutating tool and at phase boundaries (`runner/dispatcher.ts:1618-1640`, `state/invariants.ts:127-148`).
- Pond invariants: 20-pond cap, unique ids, acres > 0, fingerlings integer within the per-acre cap, health/survival 0..100, growth 0..120, residue finite >= 0 (`invariants-extra.ts:222-257`).
- Inventory lot: unique id, non-negative quantity/value; fish grade is an arbitrary string so it persists.
- No fish receivable is created: `sell_fish` is cash-settled (`animal-enterprises.ts:1633-1640`).
- NAV prices the pond structure (stage 1) and any unsold fish inventory.
- Missing: pond field linkage, pond-structure linkage, mass balance, and a check that `survivalPct` agrees with `fingerlings`.

## Guard-path results

| Guard | Result | Class |
|---|---|---|
| 21st pond | Handler refuses `POND_LIMIT_REACHED`, dispatcher reports `HARNESS_ERROR` | fail (FP-21) |
| Over-stocking an acre | Handler refuses `FINGERLING_CAP_EXCEEDED`, dispatcher reports `HARNESS_ERROR` | fail (FP-21) |
| Build on the leased opening field | Handler refuses `FIELD_NOT_OWNED`, dispatcher reports `HARNESS_ERROR` | fail (FP-21) |
| Out-of-season stock/harvest | `OUT_OF_SEASON` (registered) | pass |
| Repeat care/aerate/treat | `ALREADY_*` unregistered -> `HARNESS_ERROR` | fail (FP-21) |
| Dead-fish sale | `DEAD_FISH_NOT_SALEABLE` unregistered, no cure | fail (FP-21) |
| Water shortfall | Delivered < demand, health and mortality change, notice | pass (FP-25/28 caveats) |
| Underfed fish | Half growth | pass (FP-27) |
| Repair at full condition | `NOTHING_TO_REPAIR` unregistered -> `HARNESS_ERROR` | fail (FP-21) |

## Findings

- **FP-20 (Critical)** - repeatability is impossible without a reachable harvest.
- **FP-21 (Critical)** - several guard paths are harness faults rather than safe refusals.
- **FP-22 (High)** - repair mints NAV far beyond its cost, distorting any profit comparison between agents that repair and agents that do not.
- **FP-32 (Medium)** - ledger drift: the stocking asset is never relieved, so accounting profit and NAV tell different stories.
- Note: score is computed from NAV; the pond repair exploit alone can dominate a year's operating margin.

## Proposed regressions

- Positive: a dispatcher-driven 365-day run builds, stocks, grows, harvests and sells at least one pond, then repeats a second cycle, with NAV reconciling to the structure plus inventory plus cash.
- Negative: each guard path above returns a registered domain code, no state change and no harness fault.
