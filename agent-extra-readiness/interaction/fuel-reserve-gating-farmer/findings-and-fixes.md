# Findings and fixes — fuel reserve, burn, delivery and cost gating

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain and/or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and kept outside the repository in `/tmp/opencode/fuel-probe-work/`.

---

## F1 — Critical: fuel burn and dry gating are opt-in; the default fleet runs dry-free while still being charged

**File/symbol:** `src/farmbench/engine/machinery-system.ts#createMachinerySystem:100` and `:160` gate all burn/tank logic on `machine.fuelTankL !== undefined`; `src/farmbench/engine/state/land-state.ts#MachineState.fuelTankL:56` declares the field optional and `src/farmbench/engine/scenario.ts:100-107` (opening machines) never sets it on power units.

**Live-caller chain:** `src/farmbench/engine/tick.ts#runTick` → `src/farmbench/engine/systems.ts#createStandardSystems` → `src/farmbench/engine/machinery-system.ts#createMachinerySystem:71-209` → the guarded blocks at `:100-111` and `:160-171`; meanwhile `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1140-1167` posts fuel cost unconditionally for every progressed order.

**`--seed 1` probe:** `bun /tmp/opencode/fuel-probe-work/discover.ts` → all 10 opening machines have `fuelTankL: null`. `fuel-probe.out2.json` field `stage45.unrefueled`: `start_work_order(till)` + `activate_work_order` on `utility_tractor_75` with no refuel produced statuses `active → complete` over 2 ticks, `tank: null` on every tick, and two `fuel` ledger debits of 6,597¢ and 6,000¢ for **zero physical litres burned**.

**Impact:** the lens's core guarantee — fuel gates field work — is false on a fresh farm. An agent that never calls `refuel` (nothing in orientation tells it to) gets full throughput and a fuel bill that has no physical basis.

**Fix:** initialise `fuelTankL`/`fuelCapacityL` from `src/farmbench/engine/machinery-system.ts#fuelCapacityFor:312` for every opening machine in `src/farmbench/engine/scenario.ts`, and remove the `fuelTankL !== undefined` opt-in at machinery-system.ts:100/160 by treating `undefined` as a full tank via that helper. Add a regression test that a seed-1 work order cannot complete with `fuelTankL` undefined.

---

## F2 — High: `runScheduler` posts a flat hourly fuel charge, not litres burned × delivered price

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:930-971` posts `Math.max(1, Math.round(fuelLitresValue * 100 * fuelMultiplier))` at line 945; `#createSchedulerSystem:1158` sets `fuelLitresValue = progressed.hours * 12 * tillageFactor`. The 100¢/L rate is neither `src/farmbench/engine/machinery.ts#DIESEL_PRICE_CENTS_PER_L:588` (120) nor `FUEL_DELIVERY_FEE_CENTS_PER_L:590` (15) nor the 128.25¢/L bulk price.

**Live-caller chain:** `runTick` → `createSchedulerSystem:1140` → `runScheduler` → loop at `:1148-1167` → `postWorkOrderCosts:931` → `applyEffects` → `src/farmbench/engine/ledger.ts#postLedgerEntry` `fuel`/`repairs`/`cash`. `machineFuelBurnL` is called on a different branch (`src/farmbench/engine/machinery-system.ts:106`) and its result never reaches this posting.

**`--seed 1` probe:** refueled run — tank 70 L → 0 L in one 5.520797 h progress event, posted `POST-000011` `fuel` debit **6,625¢** (= 5.520797 × 12 × 100), not 70 L × 128.25¢ (8,978¢) or 70 L × 120¢ (8,400¢). 4 L run — 4 L physically burned, 6,597¢ posted. Unrefueled run — 0 L physically burned, 12,597¢ posted. Full year — `fuel` 49,797¢ vs `fuel_expense` 67,200¢ (probe2 `year.ledger`).

**Impact:** bulk discounts, the 15¢/L delivery fee and actual burn never change the operating expense, so the economy is not responding to the fuel decisions the lens audits.

**Fix:** compute one `burnL` per progressed order in a shared helper based on `machineFuelBurnL(hours, catalogRate, uplift)` (already used by machinery-system.ts:106-110) and pass it to `postWorkOrderCosts` in place of `progressed.hours * 12`; price it with `fuelDeliveryCostCents(burnL)` (or the consumed lot value from `src/farmbench/tools/registry/machinery-logistics.ts#consumeDiesel:585-618`) instead of the literal 100 at line 945. Keep `tillagePolicyFor(...).fuelMultiplier` as a multiplier on that shared quantity.

---

## F3 — High: dry-tank pauses are operator pauses with no fuel-aware recovery in the resume tools

**File/symbol:** `src/farmbench/engine/machinery-system.ts:194-200` calls `pauseWorkOrder(order, 'operator', 'machine refuel — tank dry', …)`; `src/farmbench/tools/registry/scheduler.ts#get_work_order_resume:849-919` and `#resume_work_order:986-1080` feed `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:330` only day/window/operator inputs; `src/farmbench/engine/observe.ts:908-917` emits the bare paused reason with no enabling tool.

**Live-caller chain:** `runTick` → `createMachinerySystem:189-201` → `pauseWorkOrder` → status `paused_operator` → `get_work_order_resume`/`resume_work_order` → `autoResumeDecision` → `workOrderResumePriority` policy. The working recovery path is a different tool: `src/farmbench/tools/registry-work-order-activation.ts:727-728` (`activate_work_order` resumes `paused_operator`).

**`--seed 1` probe:** after a 4 L tank ran dry at 86.4%, `get_work_order_resume` returned `{allowed:false, action:'hold', decisionCode:'WORK_ORDER_PAUSED', reason:'operator pauses are never resumed automatically'}` (`fuelPhraseInResume: false`). After `refuel → 70 L`, `resume_work_order` still returned `WORK_ORDER_PAUSED` and the order stayed `paused_operator` (probe2 `recovery`). Only `activate_work_order` after refuel resumed and completed it (probe3: 86.4% → complete, tank 63.55 L).

**Impact:** an agent following the obvious `resume_work_order` path is stuck until auto-cancel (21 days), losing a near-complete order; no tool advertises the real recovery.

**Fix:** use a distinct `paused_fuel` kind/reason at machinery-system.ts:194-200; extend `autoResumeDecision` and both resume-tool call sites to accept a `fuelReady` predicate (`fuelTankL >= requiredL`) and return `enablingTool: 'refuel'`; add a dry-fuel branch to `observe.ts:908-917` naming `refuel` then `activate_work_order`.

---

## F4 — High: `FUEL_TANK_RESERVE_L` is a dead constant; the dry gate uses a 0 L floor

**File/symbol:** `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L:594-595` is defined as 5 L with a doc comment promising a safety floor. A repository-wide search finds no production reader: the only occurrences are the definition, public-barrel re-exports and tests.

**Live-caller chain that should consume it but does not:** `runTick` → `createMachinerySystem:100-111` (burn) / `:160-171` (draw) tests `tankBefore < burnL`, and `src/farmbench/tools/registry/machinery-logistics.ts:224-233` computes `space = capacity - tankBefore` — neither references the reserve. `src/farmbench/engine/state/invariants-foundation.ts:315-321` only checks non-negativity and capacity.

**`--seed 1` probe:** `refuel {litres:4}` set `fuelTankL: 4` (probe accepted, `reserveThresholdL: 5`); the next till tick progressed 5.497415651205992 h, drew the tank to 0, and paused only then, at 86.39684706514977% complete (`fuel-probe.out2.json` `stage45.refuel4/ticks/pausedOrder`).

**Impact:** the documented reserve never prevents a machine from working its last litres, so an agent cannot rely on the published "safety floor" to protect an in-progress pass.

**Fix:** consume the constant at machinery-system.ts:100-110/160-171 (`tankBefore - FUEL_TANK_RESERVE_L` as usable litres, or gate at `burnL + FUEL_TANK_RESERVE_L`), expose `fuelReserveL`/`usableL` in `get_machinery_status` and the observation fuel view, and add a regression test that a tank at 4 L cannot start a 5.5 h burn.

---

## F5 — Medium: published `refuelTank` helper has no live caller; the fill/clamp is duplicated inline in the tool

**File/symbol:** `src/farmbench/engine/machinery.ts#refuelTank:149-156` (`Math.max(0, Math.min(capacity, current + amount))`) is re-exported by `src/farmbench/public/engine.ts:745` and `public/engine-operations.ts:109`, but has no caller in `src/` outside the barrels; `tests/unit/engine/machinery-labor.test.ts:45` is its only direct consumer.

**Live-caller chain:** `invokeTool('refuel')` → `src/farmbench/tools/registry/machinery-logistics.ts#machineryLogisticsToolEntries:183-393` → `fill = Math.min(litres, space)` at `:233`, `fuelTankL: Math.round((tankBefore + fill) * 100) / 100` at `:268`, and the same inline pattern at `:339`. None of these call `refuelTank`.

**`--seed 1` probe:** `refuel {litres:200}` on a 70 L-capacity tractor returned `litres: 70`, `fuelTankL: 70` — the clamp works, but via the inline duplicate; the helper called directly with `(0,200,200)` returns 200 (probe field `stage3.refuelTankHelperExample`).

**Impact:** a documented helper is dead code and any future fix to its rounding/clamping will silently diverge from the live tool.

**Fix:** replace the three inline fills at machinery-logistics.ts:233/268/339 with a single `refuelTank(tankBefore, availableLitres, capacity)` call (rounding once in the helper), add an `@lat` code reference, and delete the duplicated arithmetic.

---

## F6 — Medium: `refuel` reports `costCents: 0` while posting 8,400¢ to `fuel_expense`, and delivered price ≠ consumed price

**File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts:381-391` sets `costCents: delivery?.costCents ?? 0`; the same invocation posts `fuel_expense` at `:347-364` from `consumeDiesel:585-618` book value. `src/farmbench/engine/machinery.ts#fuelDeliveryCostCents:573` prices delivered litres at 135¢/L before the tier.

**Live-caller chain:** `invokeTool('refuel', {machineId, litres, source:'yard'})` → machinery-logistics.ts:210-392 → `consumeDiesel:585-618` → `postLedgerEntry(... fuel_expense/inventory …):347-364` → ledger; `scheduleFuelDelivery:453-533` is the only path whose `costCents` reaches the response.

**`--seed 1` probe:** `refuel {machineId:'utility_tractor_75', litres:200, source:'yard'}` returned `costCents: 0`, `yardDrawnL: 70`, `cashDelta: 0`, while `POST-000010 "Refuel utility_tractor_75 (yard)"` debited `fuel_expense` 8,400¢ and credited `inventory` 8,400¢. By contrast the yard order reported and posted exactly 128,250¢ (stage 2).

**Impact:** the agent cannot reconcile a refuel response with the ledger, and the "delivered price" from `fuelDeliveryCostCents` (128.25¢/L after bulk discount) is not the price applied when those litres are burned (FIFO book value, 120¢/L here).

**Fix:** return structured cost data from the yard-fill branch — `{ quotedDeliveryCents, consumedBookCents, ledgerPostingId, effectiveCentsPerL }` — and have the ledger posting use the same effective price helper that is reported. Document the `fuel` vs `fuel_expense` split in the observation view (stage 6 fix 3).

---

## F7 — Medium: orientation exposes tank fields but no reserve, diesel-stock cross-reference or burn forecast

**File/symbol:** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries:148-219` publishes `fuelTankL`/`fuelCapacityL`/`winterDiesel` (lines 210–212) but no reserve, burn rate or diesel availability; `src/farmbench/engine/observe.ts#buildObservation` has no fuel key; `#pendingInputs:764-782` filters only `kind === 'input_delivery'`, so `fuel_delivery` orders from `src/farmbench/tools/registry/machinery-logistics.ts:513` are excluded.

**Live-caller chain:** `invokeTool('get_observation')` → `buildObservation:667` (probe: 35 keys, `observationMentionsFuel: []`, `buildObservationFuelKeys: []`); `invokeTool('get_machinery_status')` → machinery.ts:154-218; `invokeTool('get_inventory')` → `src/farmbench/tools/registry/observe.ts:333-357` (returns the diesel lot but no burn context).

**`--seed 1` probe:** all ten opening machines show `fuelTankL: null`/`fuelCapacityL: null` although `L-001` holds 1000 L of diesel; no tool reports an expected litres-per-hour figure for the queued till order. The dry-tank alert exists but only as the raw string `"machine refuel — tank dry"` with no enabling tool.

**Fix:** add a `fuel` view to `buildObservation` (tank/capacity/reserve/usable L, yard diesel on hand, incoming `fuel_delivery` litres + `dueDay`, burn forecast from catalog `fuel_l_per_hour`, last `fuel`/`fuel_expense` postings), include `fuel_delivery` in `pendingInputs`, and add `burnForecastLPerHour` to `get_machinery_status`.

---

## F8 — Medium: bulk discount changes the delivery posting but not the per-hour operating cost

**File/symbol:** `src/farmbench/engine/machinery.ts#FUEL_BULK_DISCOUNT_TIERS:554-558` and `#fuelDeliveryCostCents:572-580` are live in `src/farmbench/tools/registry/machinery-logistics.ts:315,476,558`, but `src/farmbench/engine/scheduler/index.ts:945` hard-codes 100¢/L for work.

**Live-caller chain:** `invokeTool('refuel', {machineId:'', litres:1000})` → `orderYardFuel:535-583` → `scheduleFuelDelivery:453-533` → `prepaid_expenses`/`cash` posting (quote 128,250¢, discount 6,750¢); separate work path `runScheduler:1158` → `postWorkOrderCosts:945` → `fuel` posting at the flat rate.

**`--seed 1` probe:** 1000 L order saved 6,750¢ against list; the same farm's progressed till orders still posted 6,625¢ / 6,597¢ / 6,000¢ — exactly `hours × 12 × 100`, with no 5% effect and no 15¢/L fee. `fuel_expense` debits in the year probe were 67,200¢ at the un-discounted 120¢/L book rate.

**Impact:** "careful bulk buying lowers real cost" is only half-true — it lowers cash at delivery but not the cost charged to field work, so the economic lever the lens audits cannot move the scored operating expense.

**Fix:** land bulk pricing in one shared price-per-litre helper used by `scheduleFuelDelivery`, `consumeDiesel` and `postWorkOrderCosts` (see F2 fix); add a seed-1 contrast test asserting a 1000 L bulk order lowers the subsequent `fuel` posting per worked hour versus a 100 L order.

---

## F9 — Low (adjacent evidence blocker): fixed-seed scripted year aborts before settlement

**File/symbol:** `src/farmbench/runner/scripted.ts#runScriptedFarmYear` / `#invokeDirectTool`; documented as the source of the fixed-seed reference in `lat.md/runner-scripts.md#Scripted farm driver:7-11` and `lat.md/validity-evidence.md#Baselines:7-11`.

**`--seed 1` probe:** `bun run farmbench run --seed 1 --driver scripted_farm_year` → exit 1 twice with `Canonical JSON does not allow values of type undefined`; the no-op driver completes 1460 ticks. Other processes were editing `src/farmbench/engine/*.ts` during the audit, so this may be transient, but it reproduced on two consecutive runs against the live tree.

**Impact:** the documented 365-day reference artifact cannot be regenerated as an independent cross-check of fuel settlement in this tree.

**Fix:** locate the `undefined` field in the scripted driver's settlement payload (run with `--driver scripted_farm_year` under a debugger or add a canonical-JSON strict-mode trace), make the payload omit absent keys canonically, then regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year` and verify with `bun run reference:check`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Default fleet has `fuelTankL: null`: orders complete unfuelled while `fuel` is still debited |
| F2 | High | Scheduler posts flat `hours × 12 × 100¢`, decoupled from tank draw, bulk price and delivery fee |
| F3 | High | Dry pause is `paused_operator`; resume tools hold it even after refuel; only `activate_work_order` recovers |
| F4 | High | `FUEL_TANK_RESERVE_L` has zero callers; a 4 L tank runs to empty before pausing |
| F5 | Medium | `refuelTank` helper unwired; clamp duplicated inline in the refuel tool |
| F6 | Medium | `refuel` returns `costCents: 0` while posting 8,400¢ `fuel_expense`; delivered ≠ consumed price |
| F7 | Medium | No tank/reserve/diesel-stock/burn-forecast fuel view in `buildObservation` or status tools |
| F8 | Medium | Bulk discount saves cash at delivery but never lowers posted work cost |
| F9 | Low | Seed-1 scripted year aborts with `Canonical JSON does not allow values of type undefined` |
