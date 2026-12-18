# Stage 7 — Starvation check

**Question:** with strict priority, do late-submitted or low-priority enterprise
orders eventually run rather than being starved forever?

**Runtime status:** **not re-probed.** Per the operator constraint no
`--seed 1` dispatcher probe, test, or live model call was executed. The
conclusion below is derived from the live-call graph and constants only.

## Static bounds that prevent permanent starvation

| Mechanism | Source | Effect |
|---|---|---|
| Starvation escape | `work-orders.ts#STARVATION_WAIT_TICKS = 40` (1722); `#selectNextQueuedOrder` (1737–1743) | Once the oldest queued order has waited ≥40 ticks (10 crop-year days), it dispatches first regardless of priority |
| Enterprise round-robin within a bucket | `work-orders.ts#sortWorkOrders` (1575–1600) | Equal-priority enterprises interleave instead of one draining the bucket |
| Overdue priority bump, capped | `carry-over.ts#OVERDUE_BUMP_CAP`; `index.ts:2398–2437` | A dated overdue order gains +1 priority per night up to 7, then holds — visibility, not a runaway |
| Overdue auto-cancel | `carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS`; `index.ts:2402–2416` | Stalled dated work is cancelled rather than pinning the queue head forever |
| Paused auto-cancel | `carry-over.ts#AUTO_CANCEL_PAUSED_DAYS = 21`; `index.ts:2354–2369` | Paused orders expire after 21 absolute days |
| Preemption is resumable | `work-orders.ts#preemptForHigherPriority` → `queueWorkOrder` (1680–1685) | Progress survives displacement; stale machine handover at `index.ts:1731–1764` |

## Reasoning for the persona's deliberate low-priority order

- If the low-priority order is **queued** and stays queued, its `waitTicks`
  grows from `createdTick`. At tick 40 it becomes `longestWaitingQueued` and
  `selectNextQueuedOrder` returns it ahead of every high-priority order. It
  then dispatches if a slot/operator/machine is free; otherwise it receives a
  `CAPACITY_SHORTFALL` notice and is retried next tick, still oldest.
- If the low-priority order is **active** and gets preempted, it re-enters the
  queue keeping its old `createdTick`, so it is already old and reaches the
  escape quickly (stage 4).
- If it is **dated**, the nightly +1 bump (≤7) lifts its priority before the
  escape is needed.
- If it is **paused** and never resumes, it is auto-cancelled at 21 days —
  bounded, not infinite.

So permanent starvation does not occur. The guarantee is bounded-wait, not
immediate fairness.

## What is still weak

1. **Ten days is a long SLA.** 40 ticks ÷ 4 phases/day = 10 crop-year days; in
   a 365-day season a second enterprise can be idle for ~2.7% of the year
   before its oldest order wins. No priority-adjusted aging, due-day-sensitive
   threshold, or per-enterprise SLA exists. See F5.
2. The escape is measured from `createdTick`, not from queue entry, so a
   long-lived order that was active for most of its life can win the escape
   immediately on demotion; conversely a young low-priority order waits the
   full 40 ticks. `lat.md/scheduler.md#Carry-over and resume` does not state
   this definition.
3. The escape is only in `selectNextQueuedOrder`. The active-order loop
   (`index.ts#dispatchOrder`, 807–822) uses `sortWorkOrders` + squad claims,
   with no age-based override — a low-priority *active* order can lose every
   contested slot until it is preempted into the queue.
4. Same-priority enterprises wait for the escape because the selector collapses
   round-robin (stage 5, F2).

## Fix

- Introduce priority-adjusted wait, e.g. dispatch the oldest order once
  `waitTicks >= STARVATION_WAIT_TICKS / (1 + max(0, priority))`, or lower the
  constant for dated orders near `dueDay`.
- Record `queuedAtTick` on `queueWorkOrder` and use it for the fairness read,
  while keeping `createdTick` for deterministic tie-breaks.
- Apply the same least-recently-run principle to the active loop by extending
  `orderSquadSlotClaims` with an enterprise/age tie-break.
