# Findings and fixes — maintenance-shop farmer (v4)

Severity-ranked re-analysis with exact file/symbol evidence. Every v3 finding (MSH-01..MSH-12) was re-opened against current source; no v3 line number was trusted. One seed-1 probe (`/tmp/opencode/probe-v4-shop.ts`) confirmed quote basis and job grounding; lay-up/upkeep/NAV-attribution claims are **source-verified, runtime not re-probed**. No probe result is invented.

Severity: **High** breaks the uptime edge or mints NAV; **Medium** hidden/inert/mispriced default seam; **Low** capped/cosmetic drift. Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

---

## MSH-01 — High — FIXED — shop quote now uses the stable full-condition basis

**v3:** `openRepairJob` passed `machine.resaleValueCents` to `repairQuoteCents`, minting ~126,000c NAV on a low-condition tractor.

**Current evidence.** `src/farmbench/engine/shop.ts:251-264` computes `appliedGain = min(20, max(0, 100 − machine.condition))` and calls `repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)` (`:263`); `fullConditionValueCents` is `src/farmbench/engine/machinery.ts#fullConditionValueCents:234-236`. Probe: condition 65, resale 702,000c, full basis 1,080,000c → quote **216,000c** (exactly 20% of the full basis), matching the live `repair_machine` pricing at `src/farmbench/tools/registry/machinery-repair.ts:174-178`. **Fix:** none; keep a regression that shop quote equals the full-basis quote and that NAV does not rise on repair.

## MSH-02 — High — FIXED — shop downtime now grounds the machine

**v3:** `repairDowntimeDays` got hard-coded flags (always 1 day) and completion never set `outOfService`/`readyTick`.

**Current evidence.** `src/farmbench/engine/shop.ts:254-260` now derives `peakSeason = isPeakRepairSeason(clock.day)`, `partsInStock = onHandParts(state, partId) > 0` and caller `express`; `:293-305` stamps `outOfService:true`, `readyTick`, `repairTimeDays`, `partsStatus` and `workshopJobId` on job open. Probe after `manage_shop open`: `outOfService:true, readyTick:20, partsStatus:'in_stock', workshopJobId:'JOB-0-5-0', repairTimeDays:1`. Completion clears them (`:343-344`) and `completeReadyRepairs` (`src/farmbench/engine/machinery-system.ts:496`) restores capacity. **Fix:** none; keep a regression that an open job removes the machine from scheduler capacity.

## MSH-03 — High — FIXED — service jobs make the machine service-current

**Current evidence.** `openRepairJob` sets `job.kind` to `'service'` when requested or when `machineHoursUntilService(machine) <= 0` (`src/farmbench/engine/shop.ts:275-289`), and `completeRepairJob` sets `lastServiceEngineHours: machine.engineHours ?? 0` and `maintenanceScheduled:false` for service jobs (`:345-349`), clearing the `machineryNeglectUpliftPct` breakdown driver. **Fix:** none; keep a regression that a `kind:'service'` shop job clears the due flag.

## MSH-04 — Medium — FIXED — scheduled service no longer mints NAV

**Current evidence.** `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance:1102-1127` prices parts from `repairQuoteCents(fullConditionValueCents(machine), appliedGain, false)` (`:1114-1118`), adds the fixed fee (`:1119-1127`), and still resets `lastServiceEngineHours` (`:1153-1158`). The v3 42,600c-for-270,000c arbitrage is closed at source. **Fix:** none; keep a NAV-invariance regression around scheduled service.

## MSH-05 — Medium — mostly FIXED — orientation improved, still partly blind

**Fixed:** `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:235-285`) now publishes `hoursUntilService`, `grounded`, `partsStatus`, `repairTimeDays`, `readyTick`, `coldStartRiskPct`, `fullConditionValueCents`, `laidUp` and more; `shopAlerts` adds a `shop:service-due` alert naming `schedule_maintenance` (`src/farmbench/engine/shop.ts:398-407`) and `onHandParts` treats `arrivesDay === null` as delivered (`:185`). **Open:** `maintenanceDue` still returns only a boolean `overdue` with no hours remaining (`shop.ts:189-217`); shop alerts have no `enablingTool` field and `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1034-1048`) still lacks `shop:due`/`shop:ready`/`shop:service-due` cases; `manage_shop status` returns raw part lines with a stale `arrivesDay` (`registry/shop.ts:88-97`).

**Exact fix.** Add `hoursUntilService`/`dueInHours` to `maintenanceDue`, map shop alerts to `manage_shop`/`schedule_maintenance` in `noticeEnablingTool`, and project `arrivesDay:null` for delivered lines in `shopFor`.

## MSH-06 — Medium — still-open — upkeep debt hidden in standard runs

**Current evidence.** `src/farmbench/tools/registry/finance.ts#get_upkeep:690-726` still returns only `reserveCents` when `rulesetId !== 'realism_v1'` (`:712-717`); `src/farmbench/engine/machinery-system.ts#machineryLedgerDebtPoints:918-922` returns 0 outside `realism_v1`. **`lay_up_machine` is now a public tool** (`src/farmbench/tools/registry/machinery-logistics.ts:684-748`), but upkeep deferral remains economically cosmetic in the default ruleset.

**Exact fix.** Publish upkeep items/debt in `get_upkeep` for standard runs when the seam exists, and feed `upkeepTimeWeightedDebtPoints`/`assetDebtHaircutPct` into the standard machinery hazard path or document deferral as cosmetic. Source-verified, runtime not re-probed.

## MSH-07 — Medium — mostly FIXED — lay-up reachable in standard, odometer still realism-only

**Fixed:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp:953+` no longer early-returns for `standard`; it lays up machines with `layUpRequested === true`, which the public `lay_up_machine` tool sets (`src/farmbench/tools/registry/machinery-logistics.ts:684-748`). **Open:** `applyMachineOdometer` (`:936-938`) is still `realism_v1`-only, so standard seasons accumulate no odometer distance from shop work.

**Exact fix.** Make `applyMachineOdometer` opt-in driven by `layUpRequested`/work-order hours in standard, or document its realism-only scope in `manage_shop due`.

## MSH-08 — Low — still-open — fixed bay capacity

**Current evidence.** `DEFAULT_SHOP_BAY_HOURS = 16` (`src/farmbench/engine/shop.ts:35`) with 4 hours per job (`:241`) still caps four concurrent jobs; probe `manage_shop status` reported `bayHours:16` and no setter exists in `src/farmbench/tools/`. **Exact fix.** Add a `bay_hours`/upgrade tool or derive bay hours from a structure.

## MSH-09 — Low — FIXED — cold-start helper now wired

**Current evidence.** `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:815`) now has live callers in the hazard path (`src/farmbench/engine/machinery-system.ts:179,1060`) and `get_machinery_status` publishes `coldStartRiskPct` (`src/farmbench/tools/registry/machinery.ts:34,270`). **Fix:** none; keep a regression that winter diesel changes the published risk and hazard.

## MSH-10 — High (design) — PARTIAL — published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold; `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no shop-specific band exists. **Fix:** none local; keep the bidirectional flag check.

## MSH-11 — Info — FIXED — preserved mechanics

Parts ordering/ETA/on-hand gate and balanced `repairs`/`cash` postings (`src/farmbench/engine/shop.ts:97-184`), bay and readiness gates (`:231-249`, `:332-335`), real condition gain (`:340-352`), `shopAlerts` observation wiring (`src/farmbench/engine/observe.ts`), and schema keys `action`/`partId`/`quantity`/`machineId`/`jobId` (`src/farmbench/tools/input-schema-fallbacks.json`) all remain. `buyMachine`/`sellMachine`/`leaseMachineCostCents` are intentionally unwired helpers (`src/farmbench/engine/equipment-acquisition.ts:1-51`), so the shop path is independent of trading.

## MSH-12 — Low — still-open — event damage leaves resale stale

**Current evidence.** `src/farmbench/engine/events.ts:429` still writes `{ ...machine, condition: 0 }` without recomputing `resaleValueCents`; `src/farmbench/engine/scoring.ts:364` sums raw `machine.resaleValueCents` into NAV, so a disaster-broken machine keeps its pre-damage value until repaired. **Exact fix.** Recompute resale from `fullConditionValueCents` at the condition-write site (or have scoring use `resaleValueAtCondition(machine.condition)`). Source-verified, runtime not re-probed.

## v3 findings now closed by applied fixes

- **MSH-01** — full-condition quote basis (`shop.ts:251-264`; probe 216,000c).
- **MSH-02** — job grounds the machine (`shop.ts:254-305`; probe flags set).
- **MSH-03** — service jobs reset service hours (`shop.ts:275-289,345-349`).
- **MSH-04** — scheduled service priced from full basis (`machinery-system.ts:1114-1127`).
- **MSH-09** — cold-start helper wired (`machinery-system.ts:179,1060`; `machinery.ts:270`).

- **MSH-07 (headline)** — standard lay-up via `lay_up_machine` (`machinery-logistics.ts:684-748`).
- MSH-11 was already verified working in v3 and remains so.

Not closed: MSH-05 (residual), MSH-06, MSH-08, MSH-07 (odometer residual), MSH-12; MSH-10 PARTIAL — published flags now verified bidirectionally but seed 1 remains unprofitable and no shop-specific band exists.

## Follow-up re-scan against post-v4 landed changes

Re-scanned the still-open findings against the later landed change set against current source. **No additional still-open finding was demonstrably closed:** `noticeEnablingTool` still has no shop cases (`observe-alerts.ts:1034-1048`); `get_upkeep` and `machineryLedgerDebtPoints` remain `realism_v1`-gated (`finance.ts:712`, `machinery-system.ts:918-922`); `applyMachineOdometer` is still realism-only; `DEFAULT_SHOP_BAY_HOURS = 16` has no setter; `events.ts:429` still writes condition 0 without resale recompute while `scoring.ts:364` reads raw resale. Work-order and lots/storage changes touch other seams. New caveat: MSH-10 is PARTIAL — published flags verified bidirectionally, but seed 1 is unprofitable and no shop-specific band exists.

## Recommended fix order

1. MSH-05 (due hours + enabling tools) and MSH-12 (event-damage resale) — observability and NAV correctness.
2. MSH-06 (standard upkeep debt visibility/effect) and MSH-08 (bay-hour upgrade).
3. MSH-07 odometer residual; preserve MSH-01/02/03/04/09/10 with regressions.
