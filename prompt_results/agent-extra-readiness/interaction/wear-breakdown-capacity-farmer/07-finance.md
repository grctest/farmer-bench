# Stage 7 — Finance

Persona step: confirm wear, breakdown, lay-up and repair post real ledger cost rather than notice-only records.

## Source-verified postings

- Wear/fuel per work order: `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:1691-1768` debits `fuel` and `repairs`, credits `cash` (or `inventory` for on-board fuel regime). Wear cents = `round(wearHoursValue * 100)` (1723).
- Lay-up: `machinery-system.ts#applyMachineLayUp:1570-1587` debits `repairs`, credits `cash` for `MACHINE_LAY_UP_COST_CENTS`.
- Repair: `tools/registry/machinery-repair.ts` posts `Equipment repair <id> (<vendor>)` via `applyEffects` after computing `costCents` (360–…); `shop.ts#completeRepairJob` calls `repairMachine(machine, gain, costCents)`.
- Breakdown itself: only state flags + notices in `machinery-system.ts:394-407`; no direct ledger debit.
- `facade.ts#snapshot`/`scoreFarmRun` fold ledger into NAV (`architecture.md#Run lifecycle`), so the postings affect score.

## Runtime probe (seed 1)

`get_machinery_status`/`get_action_capacity` read-outs were probed; no repair, lay-up or full work-order cost sequence was executed, so postings are **source-verified**, not probe-observed. The synthetic grounding probe showed capacity effects but no finance effect (expected — grounding alone charges nothing).

## What works / what is broken

- **Works**: wear, lay-up and repair all post balanced ledger entries with real cash impact; only breakdown is notice-only until repair.
- **Broken / missing**: `MACHINE_GROUNDED` notice has no enabling tool (stage 4), so the agent may not learn about the loss of capacity that will drive later repair finance.
- **Fix**: add `MACHINE_GROUNDED: 'repair_machine'` to `NOTICE_TOOL_BY_CODE`; optionally add a small diagnostic debit at breakdown if the design wants immediate cost recognition.
