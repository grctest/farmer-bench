# Findings and fixes — wear-breakdown capacity farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/system probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical finding: the core loop is live and settles real cash; the defects are in observability, recovery correctness and a capacity floor.

---

## F1 — High: a breakdown removes a slot with no ledger cost and no notice

**File/symbol:** `src/farmbench/engine/machinery-system.ts#createMachinerySystem:118` — the breakdown branch (lines 186–210) sets `outOfService: true`, `readyTick`, `partsStatus` and applies heavy `applyMachineWear`, but contains no `applyEffects`/`post` and no `addNoticeOnce` call. The only `type: 'post'` sites in the file are fuel delivery (496), calibration and lay-up (901) and maintenance (1010).

**Live-caller chain:** `src/farmbench/engine/tick.ts#runTick` → registered `machinery` TickSystem `createMachinerySystem().run` (`machinery-system.ts:118-129`) → `breakdownHazard` (170) → `rollBreakdown` (186). The same chain pauses the order via `pauseWorkOrder` (`machinery-system.ts:175-203` → `work-orders.ts#pauseWorkOrder:527`). No finance helper is reached.

**`--seed 1` probe:** seed-1 machinery tick with `utility_tractor_75` at condition 12 and an active 8-hour till order (`probe2.ts`, `probe3.ts`): hazard 0.1156, `rollBreakdown` true on day 1, `outOfService: true`, `readyTick: 20`, slots 10→9 (`get_action_capacity` = 9), order `paused_operator` / `pausedReason "machine breakdown"` — and `cashDelta: 0`, `repairsDelta: 0`, `postingDelta: 0`, `noticeDelta: 0`, `noticeCodes: []`.

**Impact:** the suspected seam is real — a purchased machine's promised slot is silently removed, with only a paused-work-order alert to hint at it. `lat.md/machinery-labor.md#Machinery wear` implies breakdown is a priced failure; no cost ever reaches `finance`, `cashFlow` or `activity.postings`.

**Fix:** in the breakdown branch (around lines 186–210), add a balanced `applyEffects` post (debit `repairs`, credit `cash`, amount engine-derived from `fullConditionValueCents`) and an `addNoticeOnce` notice `MACHINE_BREAKDOWN` carrying machine id, `readyTick` and cost; add a regression test that a forced breakdown yields a notice and a posting and that `get_action_capacity.machines` drops.

---

## F2 — High: `REPAIR_COMPLETED` clears `outOfService` without restoring condition, so the slot never returns

**File/symbol:** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs:423` — on `readyTick <= clock.ticks` it strips `readyTick/partsStatus/workshopJobId/expressRequested` and returns `{...rest, outOfService: false}` (line 441), then emits code `REPAIR_COMPLETED` (line 457). It never changes `condition`. `machineGrounded` (`src/farmbench/engine/machinery.ts#machineGrounded:325`) is a pure `condition < 40` check, so a broken machine stays grounded.

**Live-caller chain:** `createMachinerySystem().run` calls `completeReadyRepairs` at line 129 on every tick (including Night), then runs the wear/breakdown pass; `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55-68`) excludes both `outOfService` and `grounded`.

**`--seed 1` probe:** `probe2b.ts` after a seed-1 breakdown: before recovery `cond 10.4 / oos true / readyTick 20 / slots 9`; after 5 machinery ticks `oos false / readyTick null / notice REPAIR_COMPLETED`, but `cond 10.4`, `grounded true`, `get_action_capacity.machines = 9` and `get_machinery_status.grounded = true`. The paused order also stayed `paused_operator`.

**Impact:** the only automatic "repair" is a false recovery signal. An agent reading the notice would plan around a returned machine that is permanently grounded until it pays for a manual repair; the slot is not rebound. This directly breaks "breakdown is live, observable and correct".

**Fix:** either restore condition to at least 40 in `completeReadyRepairs` before clearing `outOfService`, or stop emitting `REPAIR_COMPLETED` and emit a neutral `DOWNTIME_ELAPSED` notice that explicitly says the machine remains grounded; require `repair_machine`/`manage_shop` to clear grounding. Add a test asserting no `REPAIR_COMPLETED` while `machineGrounded(machine)` is true.

---

## F3 — High: capacity is floored at one slot even when the entire fleet is grounded

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55` returns `machines: Math.max(base.machines, serviceableMachines)` (line 72) with `DEFAULT_CAPACITY_RESOURCES.machines = 1` (line 40). The floor is inherited by `get_action_capacity` (`registry/scheduler.ts:156-158,217`), `buildObservation` (`observe.ts:1111-1117`) and the scheduler's slot budget (`scheduler/index.ts:264,326-332`).

**Live-caller chain:** `capacityResourcesForState` ← `src/farmbench/runner/dispatcher.ts:380,1310`, `src/farmbench/engine/scheduler/index.ts#runScheduler:264`, `src/farmbench/engine/observe.ts#buildObservation:1111`, `registry/scheduler.ts#get_action_capacity:156`, `registry/machinery.ts#...`, plus work-order activation (`registry-work-order-activation.ts:80`).

**`--seed 1` probe:** `probe1.ts` set all 10 seed-1 machines to `condition: 0, outOfService: true` and read capacity back through the public tools: `capacityResourcesForState(...).machines = 1`, `get_action_capacity.machines = 1`, `get_observation.capacity.machineSlots = 1` (`floorProbe`). A single grounded machine in an 11-machine fleet correctly dropped 11→10 (`groundingProbe`), but the floor masks total grounding.

**Impact:** `get_action_capacity.machines` and the observation can never report 0, so an agent cannot detect a fully dead fleet from the capacity signal; activation still rejects grounded machines, producing a contradictory "1 slot but nothing can bind" state.

**Fix:** compute the true `serviceableMachines` count and return it when the fleet is non-empty (floor only when `state.machinery.machines.length === 0`), or add a separate `serviceableMachines` field and have agent-facing tools/reports use it; add a test that all-grounded fleet yields 0 advertised slots.

---

## F4 — Medium: `MACHINE_LAY_UP_NOTICE` and its cost are gated to `realism_v1`, absent from the default season

**File/symbol:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp:880` returns immediately unless `state.runConfig?.rulesetId === 'realism_v1'` (line 864) and `isFreezingSeason(clock.day)` (883); `MACHINE_LAY_UP_COST_CENTS = 8_500` (858), `MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` (861), emitted at 937. Called on Night at line 275.

**Live-caller chain:** `runTick` → `createMachinerySystem().run` → Night branch (273–275) → `applyMachineLayUp`; standard runs take the early return. `lat.md/machinery-labor.md#Acquisition and auctions:41` names the notice with no ruleset qualifier; root `README.md:13-14` makes `standard` the default.

**`--seed 1` probe:** `probe3.ts` Night tick at freezing day 335 — standard: cash delta 0, repairs delta 0, posting delta 0, 0 lay notices, 0 laid-up. `realism_v1`: cash −85,000, repairs +85,000, 10 postings, 10 `MACHINE_LAID_UP` notices, 10 laid-up. `probe5b.ts` confirmed `buildObservation.notices` and `activity.postings` carry the realism notices/costs.

**Impact:** a standard-season agent never sees the lay-up code or pays winter storage, so the documented machinery finance event does not exist in the leaderboard default ruleset.

**Fix:** either remove the `realism_v1` early return so standard also posts the cost/notice, or document the gate explicitly in `lat.md/machinery-labor.md#Acquisition and auctions` and add `rulesetId` to `buildObservation` so the agent knows which behavior applies.

---

## F5 — Medium: no agent-facing lay-up tool; two phantom tool hints

**File/symbol:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` has 410 tools (`probe6.ts`) with no `lay_up_machine` or `get_freeze_status`; the names exist only in `src/farmbench/tools/input-schema-fallbacks.json`, which advertises them to agents. `findTool('lay_up_machine')` and `findTool('get_freeze_status')` both return null.

**Live-caller chain:** none — the fallback schema is consumed by the registry's argument normalization, but no handler is registered. `MACHINE_LAY_UP_NOTICE`'s only caller is the automatic Night pass (F4).

**`--seed 1` probe:** `probe6.ts` — `totalTools: 410`, `layUpToolRegistered: false`, `getFreeze: null`; machine-related tools are only `get_machinery_status`, `buy_machine`, `sell_machine`, auction tools, `repair_machine`, `configure_machine`, `lease_machine`.

**Impact:** an agent following the schema hint issues a tool call that cannot dispatch; lay-up is either automatic (realism) or impossible (standard), so the agent cannot plan a deliberate winter-storage decision.

**Fix:** register real `lay_up_machine` / `get_freeze_status` tools wired to `applyMachineLayUp` and `isFreezingSeason` (`machinery.ts#isFreezingSeason:694`), or delete the stale hints from `input-schema-fallbacks.json`.

---

## F6 — Medium: `buildObservation` hides which machines are grounded and never reports the breakdown notice

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` publishes `capacity.machineSlots` (line 1117) from `capacityResourcesForState` (1111) but no per-machine machinery view; its published keys (probe5b) contain no `machines` field. The breakdown branch of `machinery-system.ts#createMachinerySystem:118` emits no notice (F1), so observation has no breakdown entry.

**Live-caller chain:** `buildObservation` ← `get_observation` tool (`registry/observe.ts:251-260`) and the provider loop per round; observation keys published to `get_observation` confirmed in probe1/probe5b.

**`--seed 1` probe:** `probe5b.ts` `obsKeys` lists 30 keys with no `machines`; `probe3.ts` `breakdownFinance.observationAlerts` contains only the paused-order alert, `noticeCodes: []` on the broken machine. `get_machinery_status` does expose `grounded/outOfService/readyTick` (probe2), so the data exists but is not in the default observation.

**Impact:** a text-only agent that reads only `get_observation` cannot tell which machine lost its slot or that a breakdown occurred; it must proactively call a second tool. `lat.md/tools.md#Observations` promises grounded/out-of-service observability in the compact view.

**Fix:** add a bounded `machinery` array to `buildObservation` with `machineId`, `condition`, `engineHours`, `outOfService`, `grounded`, `readyTick`, and include breakdown/lay-up notice codes in `notices` (F1 supplies the breakdown notice).

---

## F7 — Low: documented `buyMachine` / `sellMachine` helpers have no live production caller

**File/symbol:** `src/farmbench/engine/equipment-acquisition.ts#buyMachine:7` and `#sellMachine:26` (header line 1 marks them `@intentional-unwired`). Both are named in `lat.md/machinery-labor.md#Acquisition and auctions:41`. A source-wide grep for `buyMachine(` / `sellMachine(` finds only their definitions; the `buy_machine` tool constructs the machine and posts the ledger inline (`registry/machinery.ts:268-414`).

**Live-caller chain:** none in `src/farmbench` (test-only callers). Contrast `auctionSettlement` (`machinery.ts:977`), which is live via `registry/machinery.ts:468` and `registry/machinery-auction.ts:191`.

**`--seed 1` probe:** `probe1.ts` confirmed `buy_machine` works end-to-end (10→11 slots, cash −1,470,000, postings +2) despite the helper being unused; `probe6.ts` confirmed the tool surface.

**Impact:** no behavioral bug, but the documented seam is dead code and the real acquisition logic is duplicated in the tool, so future fixes to `buyMachine` would not affect the benchmark.

**Fix:** call `buyMachine(state, machine, costCents)` from `registry/machinery.ts:411-414` (and `sellMachine` from the sell tool), or remove the helpers from the doc.

---

## F8 — Low: repair restores condition at job start, not at the ready tick

**File/symbol:** `src/farmbench/tools/registry/machinery-repair.ts#repair_machine:30` applies `repairMachine`'s condition gain immediately (line 206) and then sets `outOfService: true` / `readyTick` (207–208). `shop.ts#openRepairJob:254-322` likewise withholds the slot while `completeRepairJob:344` applies the gain later — the two paths disagree on when condition returns.

**Live-caller chain:** `invokeTool('repair_machine')` → `registry/machinery-repair.ts:36` → `repairMachine` (`machinery.ts#repairMachine:200`) → `applyEffects` post (224–232) → `readyTickAfterDays`. `manage_shop` → `shop.ts#openRepairJob` / `#completeRepairJob`.

**`--seed 1` probe:** `probe2.ts` — after `repair_machine(+40)` on a condition-25 machine, `condition = 65` immediately while `outOfService = true`, `readyTick = 16`, `repairTimeDays = 4`; slot remained 9 until recovery (probe2b: restored to 10 after 25 `end_phase`s).

**Impact:** not a functional failure, but the agent sees a "healthy" machine that cannot work, and the tool result does not state when condition versus availability returns.

**Fix:** state the timing explicitly in the tool result (`conditionRestoredNow: true, availableAtTick: readyTick`) or defer the condition gain to `completeReadyRepairs` so both repair paths agree.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Breakdown removes a slot with zero ledger cost and zero notice |
| F2 | High | `REPAIR_COMPLETED` clears `outOfService` but leaves condition 10.4 and the slot grounded |
| F3 | High | `capacityResourcesForState` floors slots at 1; a fully grounded fleet still advertises 1 slot |
| F4 | Medium | Lay-up notice/cost are gated to `realism_v1`; default season posts nothing |
| F5 | Medium | `lay_up_machine` / `get_freeze_status` are schema hints with no registered tool |
| F6 | Medium | `buildObservation` omits per-machine grounded state and the breakdown notice |
| F7 | Low | Documented `buyMachine` / `sellMachine` helpers have no live callers |
| F8 | Low | `repair_machine` restores condition at job start while withholding the slot |
