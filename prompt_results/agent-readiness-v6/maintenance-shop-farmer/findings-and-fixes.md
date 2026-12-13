# Findings and fixes - maintenance-shop farmer

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings are **source-verified** against current source unless labeled.

**Counts: Critical 1, High 3, Medium 8, Low 3.**

IDs MSH-01..03 are preserved from the prior run of this folder and re-verified. MSH-12 (prior) stays resolved for machine fire (`machinery.ts:2574-2594`).

---

## MSH-16 (Critical) - Repair is charged from a basis below the NAV it restores

- Evidence class: source-verified (source arithmetic).
- Where: `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (`1098-1108`) consumed by `#machineRepairQuote` (`1180-1229`) and `src/farmbench/tools/registry/machinery-repair.ts:307-339`; NAV side `#repairValueGainCents` (`1119-1132`) and `#realisticResaleValueCents` (`618-633`).
- Why: the charge is `fullConditionValueCents * condition/100 * gain/100` (no resale haircut, no engine-hour wear, no age), while the NAV restored is the difference of `realisticResaleValueCents`, which applies the 0.25 haircut plus wear and age (`transaction-friction.ts#appraisalResaleCents:127-142`). Net NAV per repair is `V*g/100 * (0.75*(1-wear-aging) - condition/100)`, positive whenever condition is below ~75. At condition 0 the quote floors at 1 cent (`1083-1086`) while the repair can restore the machine to condition 100, i.e. full value. Condition 0 is reachable through wear (`applyMachineWear:301-331`), fire (`applyMachineFireDamage:2574-2594`) and cold exposure (`machinery-system.ts:2640-2704`). The handler itself discloses the two bases (`chargedQuoteBasis: 'current_resale'` vs `publishedQuoteBasis: 'full_condition'`, `machinery-repair.ts:465-482`).
- Fix: make the charge basis the same projection scoring uses - in `dealerRepairQuoteCents` call `repairQuoteCents(realisticResaleValueCents(machine, machine.condition), gain, express)` - and add a floor of at least `max(1, repairValueGainCents(...))` or a published minimum visit fee so a zero-condition repair cannot be free. Keep `publishedQuoteCents` as the audit quote.
- Positive regression: a machine at condition 20, gain 20 - charged quote equals the NAV gain (within rounding) and the run's machinery NAV after the repair minus cash paid is not positive.
- Negative regression: a machine at condition 0 - the quote is a published minimum (not 1 cent) and the post-repair NAV delta does not exceed the cash charged.

## MSH-15 (High) - Preventive service restores 100 condition for a flat fee and overwrites breakdown downtime

- Evidence class: source-verified (source arithmetic).
- Where: `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (`2707-2822`, restore at `2776-2782`), pricing `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` (`292-298`), booking `src/farmbench/tools/registry/machinery.ts:1617-1683`.
- Why: the Night pass applies `repairMachine(machine, 100 - machine.condition, 0)` - a full condition repair - for `2% of (purchaseCost ?? resale) + 12,000c`. Because the basis is the *current* resale for opening-fleet machines, a low-condition machine is cheap to service while the NAV restored is the full haircut-adjusted difference (`V = 500,000c`, `c = 40`: cost ~15,000c, NAV +225,000c). The booking is not refused for an `outOfService` machine and the service clears `outOfService` while leaving a stale `readyTick`, so it also shortcuts a breakdown/fire downtime. The service also runs automatically on any overdue in-service machine (`2713-2719`), so the mint happens without an explicit decision.
- Fix: in `runScheduledMaintenance`, restore only a bounded service gain (e.g. the wear accrued since `lastServiceEngineHours`, capped) instead of `100 - condition`, price from `fullConditionValueCents` rather than the written-down resale, and skip machines whose `outOfService` ready tick has not passed (never clear `outOfService` from the service pass).
- Positive regression: service on a machine at condition 40 with 100 h worked restores at most the wear accrued in that interval, and machinery NAV after the Night minus the service debit is <= 0.
- Negative regression: a machine scheduled while `outOfService` with a future `readyTick` is not serviced until the ready tick, and its `readyTick`/downtime is unchanged by the service.

## MSH-14 (High) - Shop jobs are never pruned, so the shop dies after 12 lifetime jobs

- Evidence class: source-verified.
- Where: `src/farmbench/engine/shop.ts#completeRepairJob` (`407-447`, keeps `complete: true` records), `#openRepairJob` (`302-304`, counts only open jobs), `src/farmbench/engine/state/invariants-extra.ts#assertShopState` (`1188-1209`, rejects `shop.jobs.length > 12`).
- Why: completed jobs stay in `shop.jobs` forever and no action removes them. The 13th job ever opened returns a state the invariant rejects, which the dispatcher turns into `VALIDATION_ERROR`/`INVARIANT_VIOLATION` (`runner/dispatcher.ts:1538-1555`): after 12 jobs the shop can never be used again in a season. Open jobs whose machine was sold or whose gain is no longer wanted also hold bay hours forever (no cancel action).
- Fix: prune completed records in `completeRepairJob` (keep the last `MAX_REPAIR_JOBS`), or change `assertShopState` to cap only open jobs and add a `manage_shop action=cancel jobId=...` that releases bay hours. Keep `JOB-` ids unique via a persisted high-water counter rather than `shop.jobs.length`.
- Positive regression: after 12 completed jobs a 13th job opens and completes, and the invariant passes.
- Negative regression: an open job still counts against the bay-hours budget, and cancelling an open job releases exactly its 4 h.

## MSH-13 (High) - `manage_shop` provider schema drops `quantity`, `machineId` and `hours`

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/shop.ts:24-132` (no hand-written `inputSchema`) -> `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (`787-848`), `#mutationToolArgKeys` (`347-368`), `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`1411-1430`), `TOOL_ARG_KEYS_BY_NAME` (`303-331`).
- Why: the fallback schema keeps only argument words present in the description ("Farm shop: list maintenance due, buy parts with lead time, open a parts-and-bay-gated repair job..."). `machine_id`, `quantity` and `hours` are not described, so they are filtered out. The provider-visible `inputSchema` therefore admits only `{action, part_id, job_id, dry_run}`: `action=open` cannot name a machine (handler reads `machineId` -> `UNKNOWN_ID`), `action=upgrade` defaults `hours` to 0 (-> `VALIDATION_ERROR`), and `action=order` silently orders one unit (`numberArg(input,'quantity',1)`). The dispatch-only `validationInputSchema` (`registry.ts:825-846`) still accepts them, so behavior depends on the caller ignoring the published schema.
- Fix: give `manage_shop` a hand-written `inputSchema` in `registry/shop.ts` (action enum plus `partId`/`part_id`, `quantity` integer >= 1, `machineId`/`machine_id`, `jobId`/`job_id`, `hours`), mirroring `repair_machine`'s typed schema; alternatively add a `HANDLER_ARG_KEY_MAPS` entry and describe the arguments in the tool description so `mutationToolArgKeys` keeps them.
- Positive regression: `exportToolSchemas()` for `manage_shop` declares `quantity`, `machineId` and `hours`, and a call using them passes `validateToolArgs`.
- Negative regression: an unknown extra key is still rejected by the closed schema.

## MSH-17 (Medium) - Overlapping repair jobs overwrite downtime and clear out-of-service early

- Evidence class: source-verified.
- Where: `src/farmbench/engine/shop.ts#openRepairJob` (`289-404`, machine write `357-369`), `#completeRepairJob` (`407-447`, clear at `426-437`), `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (`1071-1144`).
- Why: `openRepairJob` never refuses a machine that is already out of service or already has an open job. It overwrites `readyTick` (a 1-day shop job can shorten a 5-day breakdown or fire downtime) and a later `completeRepairJob` sets `outOfService: false`/`readyTick: 0` without checking the machine's current `workshopJobId` or other open jobs. Separately, `completeReadyRepairs` clears `outOfService` at `readyTick` before the shop job applies its condition gain, so the machine returns to service with the gain pending and the job still holding bay hours.
- Fix: in `openRepairJob`, refuse when `machine.outOfService === true` or an open job for the machine exists; set `readyTick = Math.max(machine.readyTick ?? 0, computed)`. In `completeRepairJob`, require `machine.workshopJobId === job.id` and no other open job before clearing `outOfService`, and apply the gain in the same pass that returns the machine (or have `completeReadyRepairs` settle shop gains from the job record).
- Positive regression: a second `open` for the same machine is refused and the first job's `readyTick` is unchanged.
- Negative regression: after the machine returns at `readyTick`, completing the job applies exactly one condition gain and the job leaves the open set.

## MSH-18 (Medium) - Shop completion does not resume paused operator orders

- Evidence class: source-verified.
- Where: `src/farmbench/engine/shop.ts#openRepairJob` (`289-404`) and `#completeRepairJob` (`407-447`) versus `src/farmbench/tools/registry/machinery-repair.ts:298-316,367-386` and `src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine` (`1239-1253`).
- Why: `repair_machine` captures paused operator-held orders and persists `repairResumeWorkOrderIds`, which `completeReadyRepairs` resumes at the ready tick. Shop jobs never capture or persist the list, so orders paused by a machine breakdown stay `paused_operator` after a shop repair until the agent manually calls `resume_work_order` (operator pauses are deliberately never auto-resumed, `lat.md/scheduler.md:71`).
- Fix: capture `pausedWorkOrderIdsForMachine(state.workOrders, machineId)` in `openRepairJob` and persist it on the machine as `repairResumeWorkOrderIds` (and rewrite it, including empty, exactly like `repair_machine`).
- Positive regression: an order paused by a breakdown resumes after its shop repair reaches the ready tick; an order never paused is untouched.
- Negative regression: an order paused for weather (not `paused_operator`) is not resumed by the repair.

## MSH-19 (Medium) - Two service authorities price the same work incompatibly

- Evidence class: source-verified.
- Where: `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (`2740-2820`) versus `src/farmbench/engine/shop.ts#openRepairJob` (`315-331`, service kind at `339-342`) and `#completeRepairJob` (`430-436`).
- Why: the Night service is a flat fee for a full restore; the shop's service-kind job charges `repairQuoteCents(fullConditionValueCents, gain, ...)` for at most 20 points, which at condition 40 is several times the Night fee for a quarter of the benefit. An agent choosing `manage_shop` for service pays far more for less.
- Fix: route both through one service authority - make `openRepairJob` for a service-kind job use `machineMaintenanceCostCents` and the same bounded gain as the Night pass (or make the Night pass delegate to the shop quote). Publish the quote from the shared helper.
- Positive regression: the same service on the same machine quotes the same cents through `manage_shop` and `schedule_maintenance`.
- Negative regression: a repair-kind shop job still prices the condition gain separately from routine service.

## MSH-20 (Medium) - Replacement-cover booking has no live tool caller

- Evidence class: source-verified.
- Where: `src/farmbench/engine/shop.ts#bookCustomHireReplacement` (`726-798`); quote surfaced at `openRepairJob` data (`384-401`) and `shopAlerts` (`520-536`).
- Why: the quote (`ReplacementCoverQuote`, `enablingTool: 'manage_shop'`) is advertised in results and alerts, but `manage_shop` has no action that reads a machine or calls `bookCustomHireReplacement`; a repo-wide search finds no caller outside `shop.ts`. The advertised "completes the window recorded-only" capability cannot be invoked.
- Fix: add `manage_shop action=book_replacement machineId=...` (with `machineId` in the schema, MSH-13) that re-quotes from state and calls `bookCustomHireReplacement`; or remove the quote from open/alerts until it is wired.
- Positive regression: booking with a free contractor window debits the quoted fee through `contractor_expense`/cash and stamps a hire job record.
- Negative regression: booking with no free crew-days returns `CONTRACTOR_UNAVAILABLE` and posts nothing.

## MSH-01 (Medium) - Shop bay capacity upgrades are free

- Evidence class: source-verified.
- Where: `src/farmbench/engine/shop.ts#upgradeShopBayHours` (`115-132`) reached by `manage_shop action=upgrade` (`registry/shop.ts:102-112`).
- Why: bay hours are the throughput limit `openRepairJob` enforces (`305-311`), yet `upgrade` adds hours up to `MAX_SHOP_BAY_HOURS` (64, 4x the 16-hour default) with `costCents: 0` and no ledger posting, worker hours or asset purchase. The shop's central capital constraint is removed for free.
- Fix: price the upgrade with a published cents-per-bay-hour constant, post it through `pay`/`postLedgerEntry` against `cash` (or require a shop-expansion work order), check cash before mutation and return the quote; if free expansion is intended, document it and cap it at the default.
- Positive regression: upgrading 16 -> 20 bay hours debits the published cost and leaves cash/ledger reconciled.
- Negative regression: an upgrade with insufficient cash is refused and bay hours stay 16.

## MSH-02 (Medium) - Re-ordering a part bypasses its lead time

- Evidence class: source-verified.
- Where: `src/farmbench/engine/shop.ts#orderParts` (`186-202`) and `#onHandParts` (`214-221`).
- Why: parts lines are keyed only by `partId`. A new order merges into the existing line and keeps `arrivesDay`/`arrivesYearIndex` (`line.arrivesDay ?? arrival.day`). After the first delivery every later order is immediately on hand; while the first is in transit, later orders arrive on the earlier date. The 1-5 day lead time is not applied per order.
- Fix: track arrival per order (FIFO of pending quantities, or lines keyed by `partId` + arrival) and compute on-hand only from arrived quantities; at minimum use `Math.max(existingArrival, newArrival)` so no order arrives early.
- Positive regression: order 1 bearing on day 1 (arrives day 6), consume it, order again on day 10 - the second bearing is not on hand until day 15.
- Negative regression: a single first order still arrives exactly after its published lead days, across a year boundary.

## MSH-03 (Medium) - Pivot-fire structure damage leaves resale and NAV stale

- Evidence class: source-verified.
- Where: `src/farmbench/engine/machinery-system.ts#settlePivotFireExposure` (`1948-1963`) versus the canonical `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (`574-586`).
- Why: the pivot-fire path lowers `machine_shed`/`fuel_tank` condition by direct spread without recomputing `resaleValueCents` or stamping `fullResaleValueCents`. Scoring values structures from resale (`scoring.ts:454-460,824-830`), so the structure keeps its pre-fire NAV after real damage - the same class as the resolved MSH-12, on the structure path.
- Fix: replace the inline write with `applyStructureConditionWrite(structure, structure.condition - PIVOT_FIRE_CONDITION_POINTS)` and post any NAV delta consistently.
- Positive regression: after a pivot fire the shed's `resaleValueCents` equals basis x new condition / 100 and NAV drops by the same amount.
- Negative regression: a pivot fire with no shed/fuel tank changes no structure value.

## MSH-24 (Medium) - Published sale quote uses a different age basis than settlement

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/machinery.ts:833` (`machineSaleQuoteCents(machine)`, hours age) versus `:1530` (`machineSaleQuoteCents(machine, state.clock)`, calendar age); `src/farmbench/engine/machinery.ts#machineAgeYears` (`1922-1928`) vs `#machineAgeYearsAt` (`1937-...`).
- Why: the status readout omits `asOf`, so age is the engine-hour proxy (`floor(hours/1000)`), while `sell_machine` passes the clock and ages by acquisition date. A machine with a stamped acquisition date and few hours is quoted higher in status than it settles - the agent sees a price it cannot get.
- Fix: pass `state.clock` at `registry/machinery.ts:833` (or make settlement use the hours proxy). Keep one age authority.
- Positive regression: for a machine with an acquisition date and < 1,000 h, the published `saleQuoteCents` equals the proceeds `sell_machine` posts.
- Negative regression: a machine with no acquisition date keeps the hours proxy in both places.

## MSH-21 (Low) - Shop alert enabling-tool keys never match

- Evidence class: source-verified.
- Where: `src/farmbench/engine/observe-alerts.ts:3853-3857` (`'shop:service-due'`, `'shop:due'`, `'shop:ready'` in `NOTICE_TOOL_BY_CODE`) versus `src/farmbench/engine/shop.ts#shopAlerts` (`450-539`, alerts carry ids like `shop:ready:JOB-...` and no `code`).
- Why: `noticeEnablingTool` looks up `source.code`, which shop alerts never set; the id-shaped keys are dead entries. Shop alerts reach the observation without an enabling tool.
- Fix: give shop alerts a `code` (`shop:due`/`shop:ready`/`shop:service-due`) or add an id-prefix branch for `shop:` in `salesAlertEnablingTool` (`3990-...`). Keep the map keys equal to the emitted codes.
- Positive regression: an overdue shop alert resolves `enablingTool: 'schedule_maintenance'` and a ready job resolves `manage_shop`.
- Negative regression: an unrelated alert id with the same prefix does not resolve a shop tool.

## MSH-22 (Low) - Infrastructure overdue check ignores the year index

- Evidence class: source-verified.
- Where: `src/farmbench/engine/shop.ts#maintenanceDue` (`273-284`, `overdue: asset.dueDay < state.clock.day`).
- Why: only the day-of-year is compared, so a due day from a previous year reads overdue all year (and a due day later this year reads not-overdue correctly only by luck). `dayOrdinal(yearIndex, day)` exists and is used elsewhere.
- Fix: compare absolute ordinals using the asset's due year (defaulting to the current year when absent) with `dayOrdinal` (`machinery.ts:725-733`).
- Positive regression: an asset due on day 300 of the prior year is overdue on day 1 of the next.
- Negative regression: an asset due on day 200 when today is day 100 is not overdue.

## MSH-23 (Low) - A zero-gain job at full condition still consumes a part and bay hours

- Evidence class: source-verified.
- Where: `src/farmbench/engine/shop.ts#openRepairJob` (`315-331`).
- Why: at condition 100 `appliedGain = 0`, `quoteCents = 0`, yet the job opens, consumes a part and books 4 bay hours; `repair_machine` refuses the analogous case with `MACHINE_AT_FULL_CONDITION` unless the machine is out of service (`machinery-repair.ts:116-122`).
- Fix: refuse with `MACHINE_AT_FULL_CONDITION` when `appliedGain <= 0` and `machine.outOfService !== true`; keep the zero-gain restart only for an out-of-service machine.
- Positive regression: opening at condition 100 is refused and the parts line is unchanged.
- Negative regression: a zero-gain restart of a dead machine still opens and clears it after downtime.
