# 02 — Best and worst assignment and working conditions

**Stage verdict: partially functional.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| Best assignments (supervision, scouting, verification, light work) | `delegate_work_order`/`verify_task`/`get_org_chart` in `tools/registry/delegation.ts:29-355`; chores via `assign_task` (`registry/labor.ts:1132`) are gated on an employed hand | source-verified |
| Worst (repetitive field hours crowding out span duties / overtime) | Owner has one binding per operator (`OPERATOR_BUSY`, `registry-work-order-activation.ts:1151`); only one active owner order at a time. Hours accumulate 2 h per phase tick (`HOURS_PER_ORDER_PHASE_TICK`, `labor.ts:548`). Overtime band 1.5× above cap at Night (`scheduler/index.ts:2007-2018`). | source-verified |
| `owner_operator` band | `OWNER_OPERATOR_BANDS = { maxHoursPerDay: 12, overtimeMultiplier: 1.5 }`, loaded from `catalog/data/labour/labour.json` (`labor.ts:541-544`) | source-verified |
| 12 h cap | activation refuses `projectedHours > 12` with `OWNER_HOURS_EXCEEDED` (`registry-work-order-activation.ts:348-361`); **not** enforced per-tick or in `assign_task`/chores | source-verified |
| Zero-hire owner work | Work orders (`activate_work_order` with `operatorId: 'W-owner'`), herd work (`herd-work.ts:504-518`), and direct owner-hour tools (structures, bin prep, calibration, manure turn, perennial) are reachable with `labour === undefined` | source-verified |
| Chores with zero hires | `assign_task` is hidden until an employed hand exists (`registry/labor.ts:1136-1138`) | source-verified (F-11) |
| `workerSkillFactor` for owner | returns `1` for `W-owner` because the owner is not in `labour.workers` (`workforce.ts:1342-1361`) | source-verified (F-08) |
| `operatorQualifiedForOperation` owner exemption | owner branch returns `true` for all non-haul operations (cert exemption) but checks `fatigue >= 90` and CDL for haul (`scheduler/index.ts:282-297`) | source-verified |
| `updateWorkerDay` accrues owner fatigue | **No** — the owner is not a `WorkerState`; owner fatigue advances through `advanceOwnerWellbeing`/`advanceOwnerWellbeingTick` (`wellbeing-system.ts:66`, `labor-system.ts:410`) | source-verified (OWN-01/F-02) |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — work-order, delegation and owner-hour tools | `TOOL_REGISTRY` |
| Reachable | yes — owner work exists with zero hires; chores do not | `registry/labor.ts:1136` |
| Executed | yes — activation binds `W-owner`, scheduler dispatches, `slipForOperator` prices fatigue | `scheduler/index.ts:211,1123` |
| Effective | partial — 12 h cap at activation only; fatigue multiplier on capacity; no skill factor for owner | `capacity.ts:113`, `workforce.ts:1342` |
| Observable | yes — `owner` block + `get_action_capacity` | `observe.ts:6520`, `registry/scheduler.ts:194` |
| Settled / durable | yes — unpaid; fatigue in wellbeing | source-verified |
| Repeatable | not re-probed | — |

## Gaps

- **F-05 (Medium):** 12 h cap not enforced per tick or on direct owner-hour tools; split caps
  (10 / 12 / 16 / 18 / 24).
- **F-08 (Low):** owner harvest settlement uses neutral skill factor.
- **F-11 (Low):** no one-off chore path for a solo owner.
- **F-04 (Medium):** shared operator daily-hours seam excludes the owner.
