# Stage 3 - Work execution

Question: can the owner start/activate orders as the only operator, is qualification real, does `end_phase`/`advance_one_day` cascade correctly, and is one-person capacity neither supplemented nor deadlocked?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Start order | `start_work_order` | scheduler registry | `src/farmbench/tools/registry/scheduler.ts:340` |
| Activate order | `activate_work_order` | `activateCropWorkOrderCore` | `src/farmbench/tools/registry-work-orders.ts:2485-2613`; `scheduler.ts:372` |
| Owner binding | activation | `availableOperatorIds` includes `W-owner` | `src/farmbench/engine/scheduler/index.ts:1900-1935` |
| Qualification | activation | operator/machine capability gates | `registry-work-orders.ts:2547-2597` |
| Pause/resume/cancel | tools | scheduler entries | `scheduler.ts:440-520`, `:1297` |
| Phase close | `end_phase` | `PHASE_WINDOWS` rounds | `src/farmbench/engine/clock.ts:20-50` |
| Full-day advance | `advance_one_day` | cascade to morning, guard, bankruptcy break | `src/farmbench/runner/dispatcher.ts:1375-1440` |
| Transition cap | constant | `MAX_END_DAY_TRANSITIONS = PHASES.length + 1` | `src/farmbench/runner/phase-controller.ts:26` |
| Reflect | tool | closes reflection only | `src/farmbench/runner/dispatcher.ts:1397-1420` |
| Each order costs 2 owner hours | constant | `HOURS_PER_ORDER_PHASE_TICK = 2` | `src/farmbench/engine/labor.ts:494` |

## What works

- The owner is a valid operator in every phase, orders cost 2 hours per phase tick, and capacity is derived from serviceable machines plus the one owner slot.
- Activation refuses capability mismatches before any work, queues on pure capacity, and returns an activation view when machine/operator are missing.
- `advance_one_day` cascades phases until Morning with a guard (`MAX_END_DAY_TRANSITIONS`) and stops on bankruptcy, so it cannot spin; `end_day` only closes a reflection window.
- Pause/resume/cancel are exposed, and idempotency/round state reset after a day advance (`dispatcher.ts:1428-1434`).

## What is broken or missing

- **The owner cap does not gate binding** (stage 1): one person can be bound beyond 12 hours in interactive phases, so "one-person capacity" is not actually bounded by the published day.
- **`advance_one_day` labels a normal day as skipped.** Its envelope includes `skippedDay` with cause "advance_one_day advances a full day" whenever not reflecting (`dispatcher.ts:1432-1440`); the field name suggests a day was skipped, which is the opposite of what happened.
- **Round budgets can truncate work**: `PHASE_WINDOWS` maxRounds are 5/4/4 (plus Night), and each tool call consumes a round; a busy solo owner can be cut off mid-plan with no "carry over your remaining plan" hint beyond `end_phase`.
- **Qualification gates were verified at activation only**, not at `start_work_order`.

## Verdict for this stage

Partially functional: the solo execution path works, but the hour cap is not enforced and the result naming is misleading.

## Fixes

1. Enforce the owner hour cap at binding (stage 1).
2. Rename `skippedDay` to `advancedDay`/`dayAdvance` or omit it for `advance_one_day`.
3. Publish remaining rounds and a carry-over hint from `get_action_capacity`.

## Regression scenarios

- Positive: a solo owner activates a planting order with a capable machine and completes it, consuming seed and advancing coverage.
- Negative: a machine-less activation queues with a reason; a 13th bound hour is refused.
