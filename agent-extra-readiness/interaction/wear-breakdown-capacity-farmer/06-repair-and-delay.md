# Stage 6 — Repair and delay

## Question

Do `repairQuoteCents` / `repairPartsDelayDays` charge the ledger and withhold the slot for the modeled downtime?

## Intended contract (docs)

`lat.md/machinery-labor.md#Machinery wear` (line 11) names `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairMachine` and `machineGrounded` as the priced repair chain. `#Shop, parts and preventive maintenance` (line 65) says `openRepairJob` gates throughput on parts and bay hours using `repairDowntimeDays`/`repairQuoteCents` and `completeRepairJob` applies the real `repairMachine` gain. `lat.md/tools.md#Observations` promises `readyTick` telemetry.

## What works

- `repairPartsDelayDays` (`src/farmbench/engine/machinery.ts#repairPartsDelayDays:464`) is live through `repairDowntimeDays` (line 478, call at line ~493) in both the `repair_machine` tool (`registry/machinery-repair.ts:167`) and `manage_shop` (`src/farmbench/engine/shop.ts#openRepairJob:254`).
- probe2 invoked `repair_machine` (dealer, `conditionGain: 40`) on a seed-1 machine at condition 25: cash −432,000, `repairs` +432,000, exactly 1 posting (memo `Equipment repair utility_tractor_75 (dealer)` visible in `get_observation.activity.postings`, probe5b), condition 25→65, `outOfService: true`, `readyTick: 16`, `repairTimeDays: 4`, `partsStatus: "in_stock"`. `get_machinery_status` exposed `readyTick`, `repairTimeDays` and `repairVendor` (probe2).
- The slot was genuinely withheld during downtime: slots stayed at 9 immediately after repair and returned to 10 only after the ready tick elapsed (probe2b: `endPhasesUntilBackInService: 25`, `slots: 10`). `manage_shop` mirrors this: `openRepairJob` sets `outOfService: true` + `readyTick` and pays at open (`shop.ts:297-322`); `completeRepairJob` clears both and applies the condition gain (`shop.ts:344-355`).
- `repairQuoteCents` has live callers in `registry/machinery-repair.ts:174`, `shop.ts:263` and the night maintenance pass `machinery-system.ts:962`, so the quote is not a published-only helper.

## What is broken or missing for an AI agent

- **Condition is restored at repair *start*, not after the delay.** The tool applies `repairMachine`'s gain immediately (`registry/machinery-repair.ts:206`) while the slot stays withheld; the machine therefore sits at full condition but `outOfService` for 4+ days. This is a defensible modeling choice but means "condition" and "availability" diverge for the downtime window, and the agent cannot use a high-condition machine that is still down.
- **Bonus: auto-recovery after an unattended breakdown restores no condition at all** (stage 4, F2) — so the only reliable way back into service is a paid repair action. For a fleet whose broken machine has condition 10.4, `repair_machine` is mandatory, not optional.
- No tool surfaces the *cumulative* repair spend by machine in the capacity view; the agent must read `activity.postings` to total it.

## Fix

1. Document or change the repair-timing semantics: if condition should only recover at the ready tick, apply `repairMachine` in `completeReadyRepairs`/`completeRepairJob` instead of at invocation; otherwise label the tool result `conditionRestored: true, availableAtTick: readyTick` so the agent is not surprised.
2. Add the active repair's `readyTick` and cumulative `repairCents` to the stage-1 `machinery` observation view proposed in F6.

## Evidence citations

`src/farmbench/engine/machinery.ts#repairPartsDelayDays:464`, `#repairDowntimeDays:478`, `#repairQuoteCents:509`, `src/farmbench/tools/registry/machinery-repair.ts#repair_machine:30,167-224`, `src/farmbench/engine/shop.ts#openRepairJob:254,297-322`, `#completeRepairJob:326-355`, `src/farmbench/engine/machinery-system.ts:962`; `--seed 1` `probe2.ts` (`repair`), `probe2b.ts` (`repairRecoveryTicks`), `probe5b.ts` (`repairObservation.postings`).
