# Findings and fixes - maintenance debt and capacity cascade

Evidence classes: **source-verified** (`src/farmbench/**` read this session), **committed-artifact** (`lat.md/`, `CHANGELOG.md`), **historical** (prior `prompt_results/` reports). No **runtime-probed** finding exists: runtime was not re-probed.

## Resolved since prior audit

Prior report in this folder (historical lead only):

- **F-09-02 - Medium - annual upkeep cap can shrink below posted accrual: RESOLVED.** `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` now treats the cap as a persisted high-water mark: `capCents = max(funds[capKey] ?? 0, upkeepDeferredAccrualAnnualCapCents(totalPoints))` and writes `[capKey]: max(capCents, cumulativeCents)` (`finance-upkeep.ts:98-117`). A later drop in debt load can no longer shrink the bound below what already posted. Evidence: source-verified. Caveat: this cap bounds only the flat leg; the separate time-weighted leg is F-09-04 below.
- **F-09-01 - Medium - missing service baseline reads as fully serviced: STILL OPEN.** `src/farmbench/engine/machinery.ts#machineHoursUntilService` still does `machine.lastServiceEngineHours ?? engineHours` (`machinery.ts:240-247`), so a restored machine with 500 engine hours and no baseline reports 100 hours remaining instead of overdue, and no `SERVICE_DUE`, neglect uplift or bind refusal fires. Current gap unchanged.
- **F-09-03 - Low - separate lead-time authorities: STILL OPEN.** Four authorities remain: `src/farmbench/engine/calibration.ts#partsLeadDays` (2/14/7), `src/farmbench/engine/machinery.ts#repairPartsDelayDays` (0/5/2), `src/farmbench/engine/shop.ts#SHOP_PARTS` (1-5 days) and `src/farmbench/engine/machinery.ts#FALLBACK_LEAD_TIME_DAYS` (0/14/28). Only the repair and shop paths settle; the calibration advisory is not enabled by the live machinery factory. Current gap unchanged.

## Severity summary

| Id | Severity | Title |
|---|---|---|
| F-09-04 | High | Time-weighted upkeep accrual is uncapped, unguarded and quadratic |
| F-09-05 | High | `completeRepairJob` clears a newer downtime owner |
| F-09-06 | Medium | Deferred-upkeep debt never haircuts NAV or collateral |
| F-09-07 | Medium | Observation upkeep summary always reports zero deferred/debt |
| F-09-08 | Medium | Capacity counts units the capability gate refuses |
| F-09-09 | Medium | Upkeep deferral age resets at the year boundary |
| F-09-10 | Medium | Automatic Night lay-up posts without a cash check |
| F-09-11 | Medium | `defer_upkeep` accepts caller-supplied debt load |
| F-09-12 | Medium | Tank-machine fuel is expensed twice |
| F-09-13 | Low | Cold exposure uses daily mean temperature |
| F-09-14 | Low | Lay-up protection and slot authority disagree across years |
| F-09-15 | Medium | Replacement cover is quoted but not bookable |
| F-09-16 | Low | Repair-completion resume bypasses resume gates |
| F-09-17 | Low | Resume observed conditions ignore climate regime |
| F-09-18 | Medium | Lent machines keep their capacity slot and lending skips service/lien gates |
| F-09-01 | Medium | (prior, open) missing service baseline reads as serviced |
| F-09-03 | Low | (prior, open) separate lead-time authorities |

---

## F-09-04 - High - Time-weighted upkeep accrual is uncapped, unguarded and quadratic

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` (`:354-369`), `#postUpkeepTimeWeightedAccrual` (`:375-433`); caller `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (`:690-692`).
- **Caller chain:** `defer_upkeep` (`src/farmbench/tools/registry/finance.ts:880-989`) writes `state.upkeep.items` -> finance Night `upkeepReserveNight` -> `postUpkeepTimeWeightedAccrual` -> `applyEffects` posting `repairs` debit / `cash` credit. No tool or marker intervenes.
- **Persisted before/after:** before: item `{status:'deferred', debtPoints:D, deferredFromDay:d}` and no extra ledger row. After each Night: same item unchanged, ledger gains `repairs` debit and `cash` credit of `round((D*ceil((clock.day-d)/7) - D)*100/7)` cents. The flat leg's `upkeep_accrual_tick:*` marker is written by `applyUpkeepDeferredAccrual` but does not guard this leg.
- **Ledger effect:** uncapped integer-cent expense and cash reduction. Source-derived at constant `D`: `sum_{day=1..365} D*(ceil(day/7)-1)*100/7 = D*132,600` cents per year, versus `D*5,300` cents for the published `UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP` (25x), and it grows faster if more points are deferred longer. `lat.md/finance.md:95` states upkeep accrues under that cap.
- **Exact fix:** make one accrual authority. Either (a) delete `postUpkeepTimeWeightedAccrual` from `upkeepReserveNight` because `applyUpkeepDeferredAccrual` already posts the published 100c/point/week rate on the current debt load, or (b) fold the time-weighted increment into `applyUpkeepDeferredAccrual`'s guarded total so the existing tick marker and annual high-water cap bound the combined amount, and post with a ledger once-key derived from `(year, day, phase)`. In both cases compute deferral age from an absolute run day, not `clock.day - deferredFromDay` (see F-09-09).
- **Negative regression:** call `defer_upkeep` for one item with `debtPoints: 10`, advance 60 days, then assert (i) cumulative `repairs` debits attributable to upkeep are `<= 10*100*9` (nine weekly units, under the 53-week cap), (ii) exactly one accrual posting exists per Night tick, and (iii) re-running the same Night tick posts nothing new.
- **Positive regression:** with no upkeep items no accrual posts; after `complete_upkeep` of the item, subsequent Nights post nothing and the annual cap key stops growing.

## F-09-05 - High - `completeRepairJob` clears a newer downtime owner

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/shop.ts#completeRepairJob` (`:426-466`; the clearing write is `:442-457`).
- **Caller chain:** `manage_shop action:'complete'` (`src/farmbench/tools/registry/shop.ts:91-101`) -> `completeRepairJob` -> machine `outOfService: false, readyTick: 0` plus `repairMachine` heal.
- **Persisted before/after:** before: an old job `JOB-0-1-0` is still `complete:false` with a machine that has since returned to service and then broken down or caught fire, so the machine is `{outOfService:true, readyTick:T_new, workshopJobId:'WS-...new', condition:c}`. After completing the old job: `{outOfService:false, readyTick:0, condition:min(100,c+20)}` - the newer downtime owner is erased and an extra heal is granted.
- **Ledger effect:** no cash at completion (the job was paid at open, `shop.ts:389`), so the defect is lost downtime plus an extra condition heal (NAV gain), not a double charge.
- **Exact fix:** in `completeRepairJob`, read the machine and refuse or no-op unless the job still owns it: `machine.workshopJobId === job.id` (or the job id is recorded on the machine) and `(machine.readyTick ?? 0) <= clock.ticks`. Keep any newer `outOfService`/`readyTick`; apply the bounded `conditionGain` to the condition the job was opened against (stored on the job), never to a later lower condition.
- **Negative regression:** `manage_shop open` a repair, advance past its ready day, cause a second breakdown (or fire) so `readyTick = T2`, then `manage_shop complete` the old job: assert the machine is still `outOfService` with `readyTick === T2` and condition unchanged by the stale job.
- **Positive regression:** complete the job while it owns the downtime: `outOfService` false, `readyTick` 0, condition raised by the bounded gain, job `complete:true`; a second `complete` returns `ALREADY_CONTAINED`.

## F-09-06 - Medium - Deferred-upkeep debt never haircuts NAV or collateral

- **Evidence class:** source-verified (code) plus committed-artifact (`lat.md/machinery-labor.md:69` claims the haircut is live).
- **Where:** `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` (`:261-265`). It is exported publicly (`src/farmbench/public/engine.ts:303`, `src/farmbench/public/engine-finance.ts:253`, `api-manifest.json`) but has no production caller. The only live debt consumer is `src/farmbench/engine/machinery.ts#machineryNeglectUpliftWithLedger` (`:2136-2156`) called at `src/farmbench/engine/machinery-system.ts:430`.
- **Caller chain:** `defer_upkeep` -> debt points -> breakdown uplift only. `computeNav` machinery bucket (`src/farmbench/engine/scoring.ts:766-783`, `:1032`) and `resolveCollateralValueCents` (`src/farmbench/engine/lender.ts:706-741`) read `machine.resaleValueCents`, which debt never touches.
- **Persisted before/after:** deferring 100 machinery debt points leaves every machine `resaleValueCents`, `computeNav(...).machinery`, sale quote and collateral value identical to the clean farm; only the breakdown probability changes. The published helper would imply a 10% haircut (0.001 per point, capped 0.3).
- **Ledger effect:** none from the haircut (it is a valuation read, not a posting); the accrual itself is F-09-04.
- **Exact fix:** if the haircut is intended, apply it once at the valuation seams: in `src/farmbench/engine/scoring.ts#collectRawSums` scale the machinery (and structures) bucket by `1 - assetDebtHaircutPct(machineryDebtPoints)` from `upkeepDebtByCategory`, and in `src/farmbench/engine/lender.ts#resolveCollateralValueCents` apply the same factor to the machine value; do not apply it again in sale quotes. If it is intentionally not part of valuation, delete `assetDebtHaircutPct` and correct `lat.md/machinery-labor.md:69` so no reader expects a consequence that does not exist.
- **Negative regression:** `defer_upkeep` to 100 machinery points, then assert `computeNav(state).machinery` is the haircut-adjusted bucket and `record_collateral_pledge` on a machine reports the haircut-adjusted `collateralValueCents`; a sale quote is not discounted twice.
- **Positive regression:** a farm with no upkeep rows scores exactly the baseline NAV; completing the deferred item restores the full bucket.

## F-09-07 - Medium - Observation upkeep summary always reports zero deferred/debt

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe.ts` - `V6UpkeepRow` (`:160-166`) declares `deferred`, `dueCents`, `costCents`; the real rows are cast to it at `:231-242`.
- **Caller chain:** `buildObservation` -> `upkeep` block -> every observation/prompt.
- **Persisted before/after:** before: one `UpkeepItem {status:'deferred', debtPoints:20, materialsCostCents:5000}`. After `get_observation`: `deferredCount: 0`, `debtProxyCents: 0`, `dueCount: 1` - always, because `UpkeepItem` has none of the read fields (`upkeep.ts:133-145`).
- **Ledger effect:** none; this is a disclosure defect that hides the accrual driving F-09-04.
- **Exact fix:** read the real shape: `dueCount` = items with `status === 'due'`, `deferredCount` = `status === 'deferred'`, debt proxy from `upkeepDebtByCategory(items)` (or sum `debtPoints`); add per-item `{id, category, status, debtPoints, deferredFromDay}` to `get_upkeep` (`src/farmbench/tools/registry/finance.ts:1018-1032`) so `complete_upkeep` is targetable, and add `UPKEEP_DEBT_ACCRUAL: 'get_upkeep'` to `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:4406-4469`).
- **Negative regression:** defer one 20-point item, call `get_observation` and `get_upkeep`: assert `deferredCount === 1`, debt proxy `> 0`, and the item id appears in the readout.
- **Positive regression:** no upkeep rows -> all zeros; a done item counts as neither due nor deferred.

## F-09-08 - Medium - Capacity counts units the capability gate refuses

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:372-398`); gate `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (`:246-256` `DUE_SERVICE`, `:154-172` lease expired).
- **Caller chain:** `capacityResourcesForState` -> `runScheduler` `availableSlots` (`scheduler/index.ts:782-788`, `:1264-1271`) and `capacityTruthView.dispatchSlots` (`capacity.ts:1039-1083`).
- **Persisted before/after:** two service-overdue machines remain in `serviceable` (they are not out of service and not laid up), so `resources.machines` is 2 higher than the bindable fleet; `dispatchSlots` reports slots no order can use.
- **Ledger effect:** none directly; it delays the honest shortfall signal (orders queue with `CAPACITY_SHORTFALL` instead of `DUE_SERVICE`-driven repair guidance).
- **Exact fix:** exclude `machineServiceOverdue(machine)` and lease-expired machines from `serviceable` in `capacityResourcesForState` (the same predicates the verdict uses), so `machines` equals the bindable fleet; keep the grounded subtraction.
- **Negative regression: `get_action_capacity` with every machine overdue: `dispatchSlots` is 0 and an order reports the `DUE_SERVICE` capability constraint, not a free slot.
- **Positive regression:** after `schedule_maintenance` clears the clocks, the same call reports the restored slots; with fewer crew than machines, crew still binds.

## F-09-09 - Medium - Upkeep deferral age resets at the year boundary

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` (`:354-369`) reads `item.deferredFromDay` (day-of-year only, `upkeep.ts:133-145`); `UpkeepItem` carries no year index.
- **Caller chain:** `defer_upkeep` stamps `state.clock.day` -> year rollover -> `postUpkeepTimeWeightedAccrual` at Night.
- **Persisted before/after:** item deferred day 350; at year 2 day 10 the computation is `deferredDebtPoints(base, max(0, 10-350)) = 0` instead of 25 days of debt, so the time-weighted increment is negative and nothing posts. The prior year's deferral time is forgotten.
- **Ledger effect:** under-accrual after the boundary (the opposite direction of F-09-04), and a discontinuity in the debt trajectory.
- **Exact fix:** persist `deferredFromYearIndex` (or an absolute day) on `UpkeepItem` and compute `absoluteRunDay(clock.yearIndex, clock.day) - absoluteRunDay(fromYear, fromDay)`; validate it in `src/farmbench/engine/state/invariants-extra.ts#assertUpkeepLedgerState` (`:1293-1333`).
- **Negative regression:** defer day 350, advance to year 2 day 10, assert time-weighted points are based on 25 days, not 10 (and not zero).
- **Positive regression:** same-year behaviour is byte-identical to today for a deferral that starts and ends in one year.

## F-09-10 - Medium - Automatic Night lay-up posts without a cash check

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:2442-2565`; posting `:2495-2512`). The public tool path checks cash (`src/farmbench/tools/registry/machinery-logistics.ts:1611-1620`), the automatic Night path does not.
- **Caller chain:** `createMachinerySystem` Night -> `applyMachineLayUp` (hard-coded `automatic = true`, `:2443`) -> `applyEffects` `repairs` debit / `cash` credit 8,500c per machine up to shed capacity (15 at the opening 3,000 sq ft shed / 200 sq ft per implement).
- **Persisted before/after:** cash `C` -> `C - 8500*k` even when `C < 8500*k`; each machine gets `laidUp:true` plus year stamps. Cash can become negative (allowed by invariants, `cashCents` only needs to be a safe integer).
- **Ledger effect:** `repairs` expense and `cash` credit of 8,500c per machine, not bounded by available cash; contrasts with `layUpToolEntry`'s `INSUFFICIENT_FUNDS` refusal.
- **Exact fix:** reuse the tool's check in the Night loop - when `next.finance.cashCents < MACHINE_LAY_UP_COST_CENTS`, stop and add a once-per-day `LAY_UP_DEFERRED` notice (or use `payOrAccrue` if debt is intended, `src/farmbench/engine/ledger.ts:373-414`).
- **Negative regression:** a freezing Night with cash 0 must post no lay-up charge and leave cash non-negative; the machine stays unprotected and the cold-exposure notice fires.
- **Positive regression:** with cash available, one machine lays up once; a second freezing Night skips it via `layUpProtectionActive`.

## F-09-11 - Medium - `defer_upkeep` accepts caller-supplied debt load

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts:913-978` - for a new item the handler accepts `hours`, `materialsCostCents`, `debtPoints`, `dueStartDay`, `dueEndDay` from the caller and writes `status:'deferred'` immediately, without checking `dueWindowOpen` (`upkeep.ts:148-151`) or any engine-derived bound.
- **Caller chain:** `defer_upkeep` -> `state.upkeep.items` -> `applyUpkeepDeferredAccrual` / `postUpkeepTimeWeightedAccrual` (cash) and `machineryNeglectUpliftWithLedger` (breakdown odds).
- **Persisted before/after:** a caller can create `{debtPoints: 1e9, hours: 0, materialsCostCents: 0}` out of nothing; the next Night posts `round(1e9*100/7)` = 14.3 billion cents of `repairs`/`cash` per day before the annual cap (flat leg) and much more on the uncapped leg. At `debtPoints` around `1e15` the rounded amount exceeds `Number.MAX_SAFE_INTEGER`, so `src/farmbench/engine/ledger.ts#validatePostingEntries` (`:664-683`) throws `TypeError` inside the Night finance system - a public tool argument can fault the tick, not only drain cash.
- **Ledger effect:** arbitrary expense/cash reduction sourced from a caller number, contrary to the state-derived invariant (`lat.md/machinery-labor.md:9`).
- **Exact fix:** derive new items from engine state - require an existing engine-created item id, or a named asset plus its persisted hours/value - and clamp any accepted `debtPoints` to a published band tied to asset value and the remaining due window; refuse a `dueStartDay..dueEndDay` that excludes `clock.day` unless it is an explicit planned obligation.
- **Negative regression:** `defer_upkeep {category:'machinery', debtPoints: 1_000_000_000}` is refused (or clamped), and the following Night's upkeep debit stays under the published annual cap.
- **Positive regression:** deferring a legitimate 5-point item for 7 days accrues `5*100` cents on the flat leg and remains visible in `get_upkeep`.

## F-09-12 - Medium - Tank-machine fuel is expensed twice

- **Evidence class:** source-verified.
- **Where:** yard refuel posts `fuel_expense` debit / `inventory` credit for the diesel drawn (`src/farmbench/tools/registry/machinery-logistics.ts:1079-1098`); the work-order burn posts `fuel` debit / `inventory` credit for the same litres through `src/farmbench/engine/machinery.ts#fuelConsumptionPosting` (`:1345-1375`) called from `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (`:2146-2203`) whenever the machine has `fuelTankL`.
- **Caller chain:** `refuel` -> tank litres and inventory lot relieved -> work order progresses -> `postWorkOrderCosts` -> second expense/inventory credit.
- **Persisted before/after:** one litre goes yard lot -> machine tank (expense 1 + inventory credit 1) -> burned (expense 2 + inventory credit 2). The machine tank is not a NAV asset (`scoring.ts:780-783` prices only lots), so no bucket holds the transferred value in between.
- **Ledger effect:** fuel expense duplicated and the `inventory` account credited twice per litre; cash unchanged on both legs, but measured income (tax audit, reports) is understated.
- **Exact fix:** choose one expense authority. Either post the yard draw as a tank/inventory transfer (debit `fuel` only at burn), or keep the refuel expense and skip the `fuel`/`inventory` posting for tank machines in `postWorkOrderCosts` (post wear only). Keep integer cents and the on-board quality uplift on whichever single leg remains.
- **Negative regression:** `refuel` 100 L from the yard, run an order burning exactly 100 L, then assert the sum of fuel-related expense entries across both memos equals one priced amount (not two) and the `inventory` account is credited once per litre.
- **Positive regression:** a machine without a tank keeps its single cash fuel posting; a tank machine that never refuels still posts exactly one expense for the opening tank fuel.

## F-09-13 - Low - Cold exposure uses daily mean temperature

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:2572-2677`), specifically `temperatureC = (weather.tMinC + weather.tMaxC) / 2` (`:2586`) then `isFreezingSeason(clock.day, temperatureC)` (`:2590`) and `machineColdExposureLossPct(temperature, risk)` (`:2644`).
- **Caller chain:** Night machinery pass over machines with `fuelTankL` or `winterExposureEligible`.
- **Persisted before/after:** a frost night with `tMinC=-5`, `tMaxC=12` (mean 3.5C) charges no condition loss and no `MACHINE_COLD_EXPOSURE` notice, although the stored/implement water freezes.
- **Ledger effect:** none directly (condition/resale write only); it understates the economic loss of not laying up.
- **Exact fix:** use `weather.tMinC` for the freeze predicate and severity (the same `weatherForRunDay` row already supplies it), keeping the once-per-machine-per-day stamp and the six-night cap.
- **Negative regression:** a Night with `tMinC=-5, tMaxC=12` on an unstored machine must lose condition and publish `MACHINE_COLD_EXPOSURE`; a laid-up comparator loses nothing (`machineColdExposureComparator`).
- **Positive regression:** a Night with `tMinC=4` charges nothing and clears a stale `coldStartRiskPct`.

## F-09-14 - Low - Lay-up protection and slot authority disagree across years

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery.ts#machineLaidUpForYear` (`:733-738`, reads `layUpYearIndex === yearIndex`) versus `src/farmbench/engine/machinery-system.ts#layUpProtectionActive` (`:2389-2399`, also accepts `layUpThroughYearIndex >= yearIndex`) and `#coveredShedForNightLayUp` (`:2427-2439`, counts every `laidUp:true` row regardless of year).
- **Caller chain:** `capacityResourcesForState` and `machineCapabilityVerdict` use `machineLaidUpForYear`; cold exposure and sow occupancy use the other two.
- **Persisted before/after:** a machine laid up in year 0 (`layUpYearIndex 0`, `layUpThroughYearIndex 1`) is cold-protected throughout year 1 but counted as an available slot by capacity/capability and still occupies a shed slot; only `draw_machine_from_layup` clears it.
- **Ledger effect:** free winter protection while the unit is worked, and shed capacity blocked for other machines.
- **Exact fix:** use one predicate everywhere - either `layUpProtectionActive` for capacity/capability too (so the unit stays unavailable while protected), or clear the lay-up stamps at the end of the protected spring through a Night pass so the next season starts clean.
- **Negative regression:** lay up in year 0 and enter year 1: `get_action_capacity` must not report the unit as a free machine while `applyMachineColdExposure` still treats it as protected; one of the two must change.
- **Positive regression:** `draw_machine_from_layup` restores it to both reads at once, and a machine laid up and drawn out in the same year behaves as today.

## F-09-15 - Medium - Replacement cover is quoted but not bookable

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/shop.ts#bookCustomHireReplacement` (`:744-822`) and `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowCostCents` (`:1860-1900`) have no production caller; their quotes appear in `#openRepairJob` data (`shop.ts:403-420`) and `#shopAlerts` (`shop.ts:539-555`) with `enablingTool: 'manage_shop'`, but `manage_shop` has no replacement action (`src/farmbench/tools/registry/shop.ts:33-131`).
- **Caller chain:** `manage_shop status/due` -> `shopAlerts` -> replacement quote; no tool books it.
- **Persisted before/after:** none - the quoted fee never reaches the ledger.
- **Ledger effect:** none, because the action is unreachable; the intended `contractor_expense`/`cash` posting (`shop.ts:778-790`) never happens.
- **Exact fix:** add a `manage_shop` action (for example `book_replacement`) that validates the quote, calls `bookCustomHireReplacement`, and returns the posted id; or remove `replacementCover` from agent-visible data so no unreachable recovery is advertised. If added, it must respect the same contractor pool and cash gates and mint no lots.
- **Negative regression:** with an out-of-service machine, `manage_shop {action:'book_replacement', machineId, ...quoted fields}` currently returns `VALIDATION_ERROR`; after the fix it either books the quoted fee once or refuses `CONTRACTOR_UNAVAILABLE` with no cash move.
- **Positive regression:** no out-of-service machine -> no replacement quote in alerts; a booked window posts exactly one `contractor_expense`/`cash` entry and mints no inventory.

## F-09-16 - Low - Repair-completion resume bypasses resume gates

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (`:1049-1122`) resumes every persisted `repairResumeWorkOrderIds` entry after checking only operator availability and field trafficability; the list is captured by `src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine` (`:1178-1192`) from any `paused_operator` order on the machine.
- **Caller chain:** `repair_machine` -> `repairResumeWorkOrderIds` -> Night/downtime completion -> `resumeWorkOrder`.
- **Persisted before/after:** a planting order paused past its agronomic window (or with unmet `resumeConditions`, a closed work window, or a plow obligation) becomes `active` instead of being cancelled/held by `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:638-743`).
- **Ledger effect:** none directly; it can waste labour/fuel on a window that `autoResumeDecision` would have cancelled.
- **Exact fix:** route each resume id through `autoResumeDecision` with the same `resumeContextFor` used by the scheduler/manual resume, and apply its cancel/hold/resume outcome; restrict the persisted list to orders paused for machine reasons if that is the intent.
- **Negative regression:** pause a planting order, advance past its due window, repair the machine: the order must be cancelled (or held), never active.
- **Positive regression:** an in-window breakdown pause with a free operator resumes exactly once after repair.

## F-09-17 - Low - Resume observed conditions ignore climate regime

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scheduler/index.ts#observedConditionsForOrder` (`:543-565`) calls `dailyWeather(seed, clock.day)` with the default `normal` regime and no year index, while dispatch reads `weatherForRunDay` with `state.climate` and `yearIndex` (`machinery-system.ts:157-204`).
- **Caller chain:** `runScheduler` -> `resumeWeatherPausedOrders` (`scheduler/index.ts:1831-1844`, `:1933-1946`) -> `autoResumeDecision` `no_rain_next_ticks` / wind gates.
- **Persisted before/after:** in a drought or wet regime year, a resume gate is evaluated against normal-regime wind/rain, so an order can hold when dispatch conditions are fine or resume when they are not; no state is written by the read itself.
- **Ledger effect:** none directly; a wrong resume can waste a window or an idle day.
- **Exact fix:** resolve observed conditions through `weatherForRunDay({seed, climate: state.climate, yearIndex: clock.yearIndex, day: clock.day})` (the same authority as dispatch), keeping the field soil values as-is.
- **Negative regression:** with a persisted non-neutral climate regime and a `no_rain_next_ticks` gate, `get_work_order_resume` must report the same observed rain/wind as the dispatch gate for that day; a deliberately mismatched regime fixture must fail before the fix.
- **Positive regression:** a neutral-regime year produces identical observed values to today.

## F-09-18 - Medium - Lent machines keep their capacity slot and lending skips service/lien gates

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/community.ts#share_equipment` (`:1166-1286`); `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:372-379`, `serviceable` never filters `onLoanTo`); `src/farmbench/engine/state/invariants-community.ts#assertCommunityEquipmentLoans` (`:139-194`).
- **Caller chain:** `share_equipment direction:'lend'` finds any machine (no out-of-service, grounded, laid-up, service-overdue or lien check), sets `machine.onLoanTo`, appends an open `CommunityEquipmentLoan`, and posts a `custom_work` credit / `cash` debit fee (`community.ts:1219-1267`). Capacity and dispatch never read `onLoanTo`, so the same machine remains a full slot and can still be bound to work.
- **Persisted before/after:** before: machine in the fleet, no loan. After: `onLoanTo: neighbourId`, one open loan with `dueDay`/`yearIndex`, cash plus the engine-derived fee, and `capacityResourcesForState().machines` unchanged. `return_equipment` is manual; no Night pass ages or returns the loan.
- **Ledger effect:** income credited once per loan; no machine value leaves the balance sheet and no capacity is consumed, so the farm is paid twice for the same asset (use plus fee). A pledged machine can be lent without `lienSaleGuard`, and a broken machine can be lent at a low condition-scaled fee.
- **Exact fix:** refuse to lend a machine that is out of service, grounded, laid up, service-overdue, pledged without release, or already bound to a live work order (reuse `machineCapabilityVerdict`/`lienSaleGuard`); and either exclude `onLoanTo` machines from `capacityResourcesForState.serviceable` or make the loan a transfer that the owner cannot also dispatch. Add a Night pass or due-date reminder so an overdue loan is observable.
- **Negative regression:** `share_equipment` on a grounded/pledged/bound machine must be refused with a named code and no cash; after lending a healthy machine, `get_action_capacity` must show one fewer machine slot and `activate_work_order` on that machine must fail.
- **Positive regression:** returning the machine restores the slot and closes the loan; the fee posts exactly once and caller `feeCents` stays echoed in `ignoredArgs`.
