# Findings and fixes - wear, breakdown and capacity rebinding

**Verdict: READY-WITH-GAPS.** Wear and grounding do rebind slots and repairs do
charge the ledger; breakdown has no book cost until repaired, and the downtime
clocks disagree.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Breakdown posts no finance cost until a paid repair

- Evidence: `src/farmbench/engine/machinery-system.ts` sets `outOfService`,
  `readyTick`, `workshopJobId` and pauses orders (machinery-system.ts:485-560)
  but posts no ledger entry; cash moves only in the repair tool/shop path
  (`src/farmbench/tools/registry/machinery-repair.ts`,
  `src/farmbench/engine/shop.ts#completeRepairJob`).
- Impact: an unrepaired broken machine is a free dead asset; the loss never
  reaches `repairs`/`losses` unless the agent chooses to pay.
- Fix: post a once-keyed breakdown accrual at the Night of the failure (or an
  insurance-eligible loss record), with the repair quote as enabling evidence.

## Medium

### F2 - Two downtime clocks (`readyTick` vs quote `days`)

- Evidence: breakdown stamps `readyTick` from condition
  (machinery-system.ts:493-496); `machineRepairQuote` composes
  `repairPartsDelayDays`/`repairDowntimeDays`
  (`src/farmbench/engine/machinery.ts`, machinery.ts:1013, 1045, 2609).
- Impact: the machine can be "ready" while the quoted repair needs more time, so
  resume timing is ambiguous.
- Fix: derive `readyTick` from the same quote record, or publish both clocks and
  state which gates resume.

### F3 - Capacity readout does not attribute lost slots

- Evidence: `capacityTruthView` reports totals only
  (`src/farmbench/engine/scheduler/capacity.ts`, capacity.ts:1015-1024); the
  fleet filter is capacity.ts:372-394.
- Impact: the agent sees fewer slots with no cause.
- Fix: publish grounded/out-of-service/undelivered ids and the slot arithmetic.

### F4 - Four lead-time authorities can disagree

- Evidence: `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`
  lists `partsLeadDays` 2/14/7, `repairPartsDelayDays` 0/5/2, `SHOP_PARTS` 1-5,
  `FALLBACK_LEAD_TIME_DAYS` 0/14/28.
- Fix: document which authority each surface uses, or converge them behind one
  resolver.

## Low

### F5 - Lay-up slot release is Night-deferred and the trade-off is notice-only

- Evidence: `layUpRequested` applied by the Night pass
  (`src/farmbench/engine/machinery-system.ts`); comparator notice at
  observe-views.ts:5140-5161.
- Fix: return the projected slot delta from the tool and publish the lay-up window.

### F6 - No committed wear-to-capacity probe

- Evidence: existing maintenance-shop probes cover repair, not the capacity
  consequence; reference year is NAV-only.
- Fix: add the forced-low-condition probe in stage 8.

## Verified working (not findings)

- Wear is applied in the live Night pass (machinery-system.ts:489, 511).
- Breakdown removes the slot and pauses bound orders (machinery-system.ts:485-560;
  capacity.ts:380-394).
- Lay-up notice is emitted in standard runs (machinery-system.ts:2527;
  machinery-logistics.ts:1736).
- Repair resumes exactly the persisted paused order ids
  (`repairResumeWorkOrderIds`, `pausedWorkOrderIdsForMachine`).
