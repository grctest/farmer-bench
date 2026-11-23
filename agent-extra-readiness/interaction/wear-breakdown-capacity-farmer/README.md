# Wear-breakdown capacity farmer — readiness audit index

Scope: one narrow systems lens — **does fleet wear, breakdown grounding, lay-up and repair delay actually rebind schedulable capacity and post real finance, or is the fleet cosmetic?** The audit follows an agent through the public dispatcher (`createRun({seed:'1'})` → `createSession` → `invokeTool`) across orientation, acquisition, wear, breakdown/grounding, lay-up, repair/delay, finance and a 365-day evidence trace. It does **not** audit auctions, marketing, labor, household/succession, or broad farm profitability except where grounding directly changes capacity.

All results below are observed, not hand-authored. Because another process was editing `src/` during the audit (`machinery.ts` and `machinery-system.ts` changed line counts mid-run), the runnable tree was mirrored to `/tmp/opencode/probe-interaction-11/mirror` and verified file-for-file against live `src/` at 14:05 UTC; every probe was re-run against that final mirror. No report value was invented and no source file was modified by this audit. Cited line numbers reflect that verified 14:05 UTC snapshot; the live tree shifted `machinery-system.ts` by one line shortly afterward (`completeReadyRepairs` 423, `REPAIR_COMPLETED` 457, lay-up 858/861/880/937), so treat symbol names as the stable anchor.

## Probe setup

Environment: `export PATH="/workspace/.tools:$PATH"` (working Bun), `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-11`, seed always `'1'`. No live model provider was invoked.

| Probe | Command / method | Observed result |
|---|---|---|
| Environment verify | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, stateHash `e4f7b0d0…` |
| Orientation & acquisition & wear (`probe1.ts`) | seed-1 `createRun`→`createSession`→`invokeTool` (`get_machinery_status`, `get_action_capacity`, `get_observation`, `buy_machine`, `start_work_order`, `activate_work_order`, `end_phase`×12) | opening 10 machines / 10 slots; after used `buy_machine` 11 machines / 11 slots, cash 10,000,000→8,530,000, postings 1→3; till work decayed `utility_tractor_75` 65→64.449 and `repairs` ledger 0→4,862, postings→18 |
| Grounding / floor (`probe1.ts`) | direct seed-1 state condition/oos mutation read back through tools + `capacityResourcesForState` | condition 20 or `outOfService` → slots 11→10; **all 10 machines grounded → still 1 slot** in helper and `get_action_capacity` |
| Breakdown live caller (`probe2.ts`, `probe2b.ts`) | seed-1 `createMachinerySystem().run` with an active 8h till order, condition 12 | hazard 0.1156; `rollBreakdown` true on day 1; machine `outOfService`, `readyTick 20`, condition 10.4, order `paused_operator`/`pausedReason "machine breakdown"`, slots 10→9 (tool confirms 9) |
| Breakdown auto-recovery (`probe2b.ts`) | continue machinery ticks past `readyTick` | after 5 ticks `outOfService=false`, `REPAIR_COMPLETED` notice, **condition still 10.4, `grounded=true`, slots still 9** |
| Repair finance & delay (`probe2.ts`, `probe2b.ts`, `probe5b.ts`) | seed-1 `repair_machine` (dealer, +40) then `end_phase` to recovery | cash −432,000, `repairs` +432,000, 1 posting; condition 25→65; `outOfService=true`, `readyTick 16`, `repairTimeDays 4`; slot withheld then restored to 10 after 25 `end_phase`s; posting visible in `observation.activity.postings` |
| Lay-up standard vs realism (`probe3.ts`) | seed-1 machinery Night tick at day 335, default vs `rulesetId:'realism_v1'` | **standard:** cash delta 0, 0 notices, 0 laid-up. **realism_v1:** cash −85,000, `repairs` +85,000, 10 postings, 10 `MACHINE_LAID_UP` notices, 10 laid-up |
| Breakdown finance (`probe3.ts`) | seed-1 machinery tick through breakdown | cash delta 0, `repairs` delta 0, posting delta 0, **notice delta 0**; only a paused-work-order observation alert names `repair_machine`/`activate_work_order` |
| Year trace (`probe4.ts`) | 365 seed-1 machinery-system ticks with re-armed active orders, sampled every 30 days | condition 65→0; slots 10→9→8→…→8; 242 breakdown-days; this machinery-only path posts 0 repair cost (scheduler posts it on real work, see probe1) |
| Tool registry (`probe6.ts`) | `TOOL_REGISTRY` / `findTool` | 410 tools; `lay_up_machine` and `get_freeze_status` **not registered** though they appear in `input-schema-fallbacks.json` |

## Stage documents

1. [Orientation](01-orientation.md) — what `get_machinery_status` / `get_action_capacity` / `buildObservation` show about condition, hours, `outOfService`, grounded state and fleet slots.
2. [Acquisition](02-acquisition.md) — whether `buy_machine` raises capacity and keeps it bound to the delivered machine.
3. [Wear](03-wear.md) — whether `applyMachineWear` decays condition after real `end_phase` work and whether capacity responds before grounding.
4. [Breakdown and grounding](04-breakdown-and-grounding.md) — whether `rollBreakdown` / `machineGrounded` remove a real slot and whether paused orders recover.
5. [Lay-up](05-lay-up.md) — whether `MACHINE_LAY_UP_NOTICE` and its cost post in a standard season.
6. [Repair and delay](06-repair-and-delay.md) — whether `repairQuoteCents` / `repairPartsDelayDays` charge and withhold the slot for the modeled downtime.
7. [Finance](07-finance.md) — whether wear, breakdown, lay-up and repair post real ledger cost rather than notice-only records.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a fixed-seed year shows about slots following condition and cost being charged.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — a breakdown removes a machine slot with **zero ledger cost and zero notice**; only a paused-order alert hints at it.
2. **High** — `completeReadyRepairs` clears `outOfService` and emits `REPAIR_COMPLETED` after a breakdown without restoring condition, so the machine stays grounded and the slot never returns.
3. **High** — `capacityResourcesForState` floors machine slots at 1, so even a fully grounded fleet still advertises one schedulable slot.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/machinery-labor.md#Machinery wear`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`, `lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Carry-over and resume`, `lat.md/tools.md#Observations`, `lat.md/finance.md#Ledger`, `lat.md/simulation.md#Tick ordering`, `lat.md/agent-readiness.md#Formal audits`.
