# Stage 11 — Failure modes and recovery

**Gate result: Partial.** Most rejection codes are specific and non-destructive, and recovery tools (`manage_dairy cool_tank/service_cooler`, `repair_machine`, `resolve_night_emergency`, `activate_work_order`) exist. Three gaps: the warm-tank alert names the wrong enabling tool, a failed cooler restart has only a notice (no machine-bound recovery), and a retry/rebind does not re-establish tank→herd cooling because that binding does not exist.

## Evidence matrix

| Failure | Rejection / disclosure (source-verified) | Recovery (source-verified) | Verdict |
|---|---|---|---|
| Full tank (2,000 L) | no code, no cap (`invariants-livestock.ts:262-273`) | none | **Fails** (BT-02) |
| Cooler failure event | `COOLER_FAILURE` notice (`dairy-operations.ts:306-325`; `livestock-tick.ts:450-468`) | `cool_tank` 900¢ / `service_cooler` 4,500¢ (`animal-care.ts:1264-1335`); `resolve_night_emergency kind=cooler_failure` (`labor.ts:1124-1337`) | Partial |
| Milk above 4 °C | warm alert (`observe-alerts.ts:998-1005`) with **wrong** enabling tool `manage_livestock`; graded share correct only in `get_dairy_status` | `manage_dairy action=cool_tank` | **Fails** (BT-07) |
| 9 °C full dump | `productUnits: 0` at night (`livestock-tick.ts:1153`), notice | no ledger loss, no rebind | Partial (BT-04) |
| Missed pickup | no pickup tool; `collect` requires parlor/robot (`registry-livestock.ts:723-743`) | `manage_livestock collect` | Partial |
| Grounded / broken cooler | `machineGrounded` at condition <40 (`machinery.ts:401-403`), work-order pause with `repair_machine` + `activate_work_order` | `repair_machine` (`machinery-repair.ts:33`) | Machine-only; cooling unaffected (BT-01) |
| Failed cold start | `coldStartRiskPct` + notice (`machinery-system.ts:1124-1133`) | notice says "lay up before freeze"; no `enablingTool` | Notice-only |
| Rejected repair | `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` — all before any mutation (`machinery-repair.ts:45-199`) | retry with cash/parts/skill | Holds |
| Failed auction | `not_sold` + `NEEDS_RELIST`, 7,500¢ relist (`machinery-auction.ts:138-147,199-221`) | `relist_machine_auction` | Holds |

## Full trace

**Public tool / exact schema.** `manage_dairy` (`action`, `herdId`, `tankTempC`), `repair_machine` (`machineId`, `conditionGain`, `express`, `vendor`, `workerId`), `lay_up_machine` (`machineId`), `resolve_night_emergency` (`kind`, `hoursNeeded`, `wageCentsPerHour`, `herdId`), `activate_work_order` (`id`, `machine_id`, `machineId`, `operator_id`, `operatorId`). All generated schemas from `input-schema-fallbacks.json` except `lay_up_machine` (hand-written, stage 8).

**Registration / availability predicate.** Each single-registered; `activate_work_order` phase M/A/E; `resolve_night_emergency` M/A/E; `manage_dairy` M/A/E. Registry uniqueness at `registry.ts:432-441`. No placeholder branches in these paths.

**Handler.** Rejection paths return the unchanged `state` with a specific code before `applyEffects` (e.g. `machinery-repair.ts:197-199`, `animal-care.ts:1265-1271,1296-1302`, `labor.ts:1128-1159`). `cool_tank` writes target temperature; `service_cooler` installs ambient-sized capacity; `resolve_night_emergency` either pays overtime from the bond or zeroes herd product units (`labor.ts:1178-1336`).

**Engine mutation.** Recovery state lives on `herd.tankTempC`/`herd.cooler`, `machine.outOfService`/`readyTick`, `labourReserve`, and inventory. No handler rebinds a tank to a herd because no such field exists.

**Scheduler / Night caller.** `completeReadyRepairs` clears `outOfService` at `readyTick` (`machinery-system.ts:493-517`); nightly dairy tick re-warms the tank if the event persists; `runScheduledMaintenance` and lay-up at night (`:301-309`).

**Persisted state + invariants.** All recovery stamps persist; `assertStateInvariants` checks ledger/cash and id uniqueness. No invariant requires a failed cooling state to clear before a sale; a warm herd at >4 °C still allows `collect` with a graded discount rather than a hard block.

**Observation / alert.** Work-order breakdown alert names `repair_machine` + `activate_work_order`; warm-tank alert names `manage_livestock` (wrong tool) and cold-start notice has no enabling tool. `get_dairy_status` discloses the enabling information (temperature, required capacity, dump share).

**Ledger / NAV settlement.** Recovery costs post once (`utilities`/`repairs`/`labor` debits vs `cash` credit); no double posting on retry because rejected calls mutate nothing and successful calls are idempotency-keyed in the dispatcher (`src/farmbench/runner/dispatcher.ts:774-805`).

**Evidence class:** `source-verified`; no `runtime-probed` evidence.

## Findings

- **BT-07 (High)** — warm-tank alert `enablingTool` is `manage_livestock` while the only handler for `cool_tank` is `manage_dairy` (`observe-alerts.ts:1004` vs `animal-care.ts:1264`). Fix: change the literal and add an enabling-tool integrity regression (`src/farmbench/engine/enabling-tool-integrity.ts`).
- **BT-04 (High)** — 9 °C dump has no ledger loss.
- **BT-01 (Critical)** — retry/rebind cannot restore cooling because no tank→herd binding exists.
- **BT-12 (Medium)** — failed cold start is notice-only, and for a tank never occurs.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-07 | A text-only agent follows the warm-tank alert, calls `manage_dairy action=cool_tank`, and the tank returns to 3 °C. | Current: agent follows `manage_livestock`, which has no `cool_tank` action and returns `VALIDATION_ERROR`. |
| Core recovery | Reject repair for insufficient cash: cash/condition/inventory unchanged; retry after cash arrives succeeds and posts once; repeated identical call is idempotent. | Already holds in source. |
| BT-04 | A 9 °C dump leaves no saleable milk at full price and posts a loss; a retry of `collect` on the dumped herd gets `INSUFFICIENT_INVENTORY`. | Current: dump zeroes the accumulator with no ledger trace. |
