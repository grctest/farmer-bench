# Findings and fixes — wear, breakdown and capacity rebinding (re-run)

**Verdict: READY-WITH-GAPS.** Wear, grounding, breakdown and repair are live:
condition decays in the Night pass, broken/grounded/laid-up units leave the
serviceable fleet and lose real slots, quotes charge the ledger once, and paused
orders resume. The gaps are (1) no finance posting when a machine breaks, (2) the
capacity readout reports totals with no machine-level cause, and (3) lay-up doc/source
drift with an automatic, agent-uncontrolled 8,500¢ charge.

**Evidence basis.** Source-verified only. No tests run and no fixed-seed dispatcher
probe re-run (operator instruction); runtime behavior was **not re-probed**. Every
finding cites a file/symbol pair **with its live-caller chain**, which is sufficient
under the prompt's evidence rule.

## Severity counts

| Severity | Count | IDs |
|---|---|---|
| High | 1 | F1 |
| Medium | 2 | F2, F3 |
| Low | 3 | F4, F5, F6 |
| **Total** | **6** | |

---

## High

### F1 — Breakdown posts no finance cost until a paid repair

- **Evidence (file/symbol + live caller):** `src/farmbench/engine/machinery-system.ts#createMachinerySystem#run`, failure branch at lines 484–509: on `structuralBreak || brokeDown` it stamps `outOfService`, `readyTick: readyTickAfterDays(clock.ticks, repairQuote.days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, and pauses bound orders (lines 560–570) — but posts **no** ledger entry. Caller chain: `engine/systems.ts#createStandardSystems` → `engine/tick.ts#runTick` → `engine/facade.ts#endPhase` → `machinery-system.ts#createMachinerySystem#run`. A codebase search found no `breakdownCost`/`settleBreakdown` helper; the only `losses`/`repairs` postings in that file are fire loss (1779), pivot fire (1949), fire cleanup (2121), lay-up (2501) and scheduled maintenance (2769).
- **Impact:** an unrepaired broken machine is a free dead asset; the loss reaches the journal only if the agent elects to pay `repair_machine`/`manage_shop` (or an unrelated service is due, and `runScheduledMaintenance` skips `outOfService` units). This is the prompt's suspected "slots silently removed without a finance posting" seam, still live.
- **Exact fix:** in `machinery-system.ts#createMachinerySystem#run` failure branch (line 484), before/after the condition write, guard with `hasLedgerOnceKey(state.ledger, key)` and call `postOnceKeyedLedgerEntry` with key `breakdown:${machine.machineId}:${clock.yearIndex}:${clock.day}:${workshopJobId}` (and with `repairLedgerOnceKey`-style namespacing), debit `losses` (or `repairs`) and credit `cash`/`accounts_payable` for `repairQuote.totalCents` (or a published breakdown-accrual fraction derived from `fullConditionValueCents`). Recompute `finance.cashCents` through `accountBalanceCents` as other postings do, and emit a once-keyed notice with `enablingTool: 'repair_machine'` plus an insurance-eligible loss record if a policy covers it. Add a once-only invariant/test in `state/invariants-extra.ts` if the accrual becomes persisted state.

## Medium

### F2 — Capacity readout reports totals only; lost slots are unattributed

- **Evidence (file/symbol + live caller):** `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries#get_action_capacity` handler (lines 265–334) returns `machines` (290), `boundMachines` (292), `schedulableMachines` (293–296) with no per-machine cause; `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` (lines 1039–1083) returns `crewHours`, `choreReserveHours`, `slots`, `dispatchSlots`, optional `governingConstraint` — no machine ids/reasons. `capacity.ts#groundedMachineCountForState` (147–152) is called only from `capacityResourcesForState` (line 380) and is not surfaced. Caller chains: `TOOL_REGISTRY` → `schedulerToolEntries` → dispatcher → `get_action_capacity` → `capacityResourcesForState`; `observe` / dispatch → `capacityTruthView`.
- **Impact:** after a breakdown or grounding the agent sees a smaller slot count but no machine-level explanation from the capacity surface; it must diff `get_machinery_status` to learn why. Slot-loss magnitude and binding stay correct, so this is a planning/observability gap, not lost capacity.
- **Exact fix:** add `excludedMachines: { machineId, reason: 'grounded' | 'out_of_service' | 'laid_up' | 'undelivered' }[]` and a `machineSlotArithmetic` breakdown to `get_action_capacity`'s `data` in `tools/registry/scheduler.ts`, computed from the same `serviceable` filter in `engine/scheduler/capacity.ts#capacityResourcesForState` (reuse `groundedMachineCountForState`, `machineLaidUpForYear`, `machineDelivered`, `machine.outOfService`). Mirror the fields on `CapacityTruthView` so dispatch and reporting stay single-sourced.

### F3 — Lay-up doc/source drift; `layUpRequested` is dead and the automatic charge is not agent-governed

- **Evidence (file/symbol + live caller):** `lat.md/machinery-labor.md#Acquisition and auctions` states the public `lay_up_machine` tool "sets `layUpRequested` and lays machines up in `standard` runs via the shared night pass". Current source: `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (order 72.8) posts 8,500¢ directly and sets `layUpRequested: false` (line 1666); `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` starts `const automatic = true` (line 2443), so its `else if` branch that reads `machine.layUpRequested` (2446–2459) is unreachable. The Night path opportunistically lays up any idle, serviceable machine in a freezing season with a covered shed and posts the same 8,500¢ (2495–2512). Live caller chains: `TOOL_REGISTRY` → `layUpToolEntry.invoke` → `postLedgerEntry`; `createMachinerySystem#run` → `applyMachineLayUp` → `applyEffects#post`. `MACHINE_LAY_UP_NOTICE` is live in both (2546; machinery-logistics.ts:1699).
- **Impact:** a real 8,500¢/machine finance posting occurs without an agent decision, and the documented signal the agent would use to pre-price/avoid it is never read. The cost is not notice-only (that part is fixed), but it is not controllable through the documented seam.
- **Exact fix:** make one of two coherent choices — (a) set `automatic = false`/read `layUpRequested` in `applyMachineLayUp` so the tool's flag gates the paid action (removing dead code), or (b) keep the automatic winter policy but update `lat.md/machinery-labor.md#Acquisition and auctions` to state it and publish each posting as an agent-visible ledger line with `enablingTool: 'lay_up_machine'`. Preserve the `layUpProtectionActive` guard so the tool and Night paths cannot double-charge.

## Low

### F4 — Four lead-time authorities can disagree; only one binds slots

- **Evidence:** `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` and source publish `calibration.ts#partsLeadDays` (2/14/7), `machinery.ts#repairPartsDelayDays` (0/5/2), `shop.ts#SHOP_PARTS` (1–5), `machinery.ts#FALLBACK_LEAD_TIME_DAYS` (0/14/28). Live caller chain for the binding one: `repairPartsDelayDays` → `repairDowntimeDays` → `machineRepairQuote` → `machinery-repair.ts#repair_machine` / `machinery-system.ts#createMachinerySystem` / `shop.ts#openRepairJob` → `readyTick`. The others stay advisory (documented).
- **Impact:** an agent comparing shop status to the quote can see two different downtimes for one job; settlement is correct but confusing.
- **Fix:** mark advisory surfaces `settlementInput: false` explicitly and name `machineRepairQuote.days` as binding, or converge `partsLeadDays`/`SHOP_PARTS` display behind the one quote resolver.

### F5 — No committed forced-low-condition wear→capacity probe

- **Evidence:** `src/farmbench/validity/runtime-reprobe.ts#RUNTIME_REPROBE_SEAMS` calls only `get_machinery_status` (seed `'3'`, line 66) and asserts `code === 'OK'` + hash stability; it never forces low condition or asserts `get_action_capacity.machines` falls. No other committed artifact covers wear→capacity (maintenance-shop probes cover repair settlement).
- **Impact:** no reproducible `--seed 1` evidence that capacity tracks condition; auditors must rely on static reading.
- **Fix:** add an operator-authorized probe that drives a machine below `GROUNDED_CONDITION` through normal ticks and records `get_action_capacity`/`get_machinery_status` plus the once-keyed ledger posting, and re-binding after repair.

### F6 — Graded pre-grounding slowdown is absent from the capacity readout

- **Evidence:** `machinery.ts#machineWorkRateFactor` (375–382) is live in `scheduler/index.ts#runScheduler` (1111), `crop-operations.ts` (437), `dairy-operations.ts` (611), `livestock-tick-helpers.ts` (562); `capacity.ts#capacityResourcesForState` keeps the slot until condition < 40. `get_action_capacity` publishes no pace factor. Caller chain: `TOOL_REGISTRY` → `get_action_capacity` → `capacityResourcesForState`.
- **Impact:** an agent optimizing on `machines`/`schedulableMachines` sees no change as condition decays 100→41 even though work throughput falls; the slot is binary by design, so only the disclosure is missing.
- **Fix:** publish `machineWorkRateFloor`/`degradedMachines` on `get_action_capacity` from `machineWorkRateFactor` and `observe-views.ts#projectAssetWatch`.

---

## Verified working (not findings)

- `applyMachineWear` runs in the live Night/full tick for worked machines
  (`machinery-system.ts#createMachinerySystem#run` lines 497, 518) and recomputes NAV.
- `rollBreakdown`/`machineGrounded` remove the slot: `capacity.ts#capacityResourcesForState`
  subtracts `groundedMachineCountForState` (380, 393) and excludes `outOfService`,
  laid-up and undelivered units (372–378); dispatch gates in
  `scheduler/machine-capability.ts#machineCapabilityVerdict` (185) and
  `scheduler/index.ts` (1894). Orders pause with reason `machine breakdown`.
- Lay-up notice (`MACHINE_LAY_UP_NOTICE`) and 8,500¢ cost post in standard runs in
  both the tool and Night paths; no double-charge via `layUpProtectionActive`.
- Repair resumes exactly the persisted paused order ids
  (`repairResumeWorkOrderIds` ← `pausedWorkOrderIdsForMachine`), with scheduler
  breakdown-recovery fallback; `completeReadyRepairs` runs every tick.
- All helpers named in `lat.md/machinery-labor.md`/`#scheduler.md` have live callers:
  `applyMachineWear`, `rollBreakdown`, `machineGrounded`, `repairQuoteCents`,
  `repairPartsDelayDays`, `repairDowntimeDays`, `machineRepairQuote`,
  `pausedWorkOrderIdsForMachine`, `readyTickAfterDays`, `MACHINE_LAY_UP_NOTICE`,
  `capacityResourcesForState`, `buildObservation`. No published-only helper among them.
- Observation surfaces grounded/broken machines and enabling tools:
  `observe.ts#buildObservation` `infrastructure.machines`,
  `observe-views.ts#projectAssetWatch`, `get_machinery_status` (grounded,
  outOfService, readyTick, laidUp), paused-order alerts naming `repair_machine`.

---

## Resolved since prior audit

The prior report in this folder was treated as a historical lead only; current source
was re-traced. Status of each prior finding:

| Prior ID | Prior claim | Current status |
|---|---|---|
| F1 | Breakdown posts no finance cost until paid repair | **NOT RESOLVED** → now F1 (High). Failure branch still has no ledger posting. |
| F2 | Two downtime clocks (`readyTick` vs quote `days`) | **RESOLVED.** `machinery-system.ts:501` now sets `readyTick: readyTickAfterDays(clock.ticks, repairQuote.days)` from the same `machineRepairQuote` record used for the quote; `machinery-repair.ts:372` does the same. One downtime clock. |
| F3 | Capacity readout does not attribute lost slots | **NOT RESOLVED** → now F2 (Medium). `get_action_capacity`/`capacityTruthView` still totals-only. |
| F4 | Four lead-time authorities can disagree | **NOT RESOLVED** → now F4 (Low); explicitly disclosed in `lat.md`. |
| F5 | Lay-up slot release Night-deferred and trade-off notice-only | **PARTIALLY RESOLVED.** The `lay_up_machine` tool now posts 8,500¢ and stamps `laidUp` immediately (no Night deferral for the tool), and cost is a real posting, not notice-only. But `layUpRequested` is dead and the automatic Night charge is agent-uncontrolled → now F3 (Medium). |
| F6 | No committed wear-to-capacity probe | **NOT RESOLVED** → now F5 (Low). `runtime-reprobe.ts` still checks only `get_machinery_status` code/hash. |

All prior "verified working" items were re-confirmed above; none regressed.
