# Stage 6 - Same-tick dependency

Prompt stage 6: construct a case where agronomy changes trafficability and
verify the scheduler sees the new value in that same tick.

## Construction (source trace, fixed-seed probe design)

Setup: a field `F` with an active (or queued) work order, trafficable at the
start of phase P. A flood event triggers in phase P.

1. `events` (slot 2) appends the event with `startTick = completedClock.ticks`
   and `expiresAtTick` - `src/farmbench/engine/events.ts:838-850`;
   `isEventActive` is true at that tick - `events.ts:460-471`.
2. `scheduler` (slot 3) resolves the field from the incoming state
   (`scheduler/index.ts:710-712`) and reads `field.trafficable`. That value was
   written by agronomy during phase P-1, when the flood did not exist, so it is
   `true`. The active order is not paused (`965-968`), the queued order is not
   skipped (`1235-1238`), and work progresses. Progress stamps
   `lastProgressTick = completedClock.ticks` (`work-orders.ts:1177-1184`).
3. `agronomy` (slot 4) computes `floodActive` from the same event list
   (`agronomy.ts:1419-1423`), sets `trafficable = false`
   (`1440-1444`) and persists it (`1534`).
4. `machinery` (slot 8) sees the order's `lastProgressTick === clock.ticks`
   but its post-hoc guard only pauses **frozen** ground
   (`machinery-system.ts:277-309`, `540-549`, `634-639`). Flood is not frozen,
   so wear and fuel for the flooded work are charged.

Result: in tick P the producer wrote `false`, the consumer acted on `true`.
At P+1 the scheduler finally pauses the order with a `WORK_ORDER_PAUSED`
notice (`974-991`).

Probe design if runtime were authorized (it is not in this batch): `--seed 1`,
standard farm, one active till order, run phases until an `EV-*-flood` event
appears (`state.events` in a snapshot); assert the order's `lastProgressTick`
equals the event's `startTick`. Expected today: equal (the bug). Expected after
the fix: no progress at or after `startTick`.

## Related cases

- **Reopen direction**: the agent installs tile drainage mid-phase
  (`install_tile` writes `field.drainage`). Scheduler at P still sees `false`;
  agronomy at P applies `tileReopensField` (`agronomy.ts:1430-1439`,
  `tile-drainage.ts:387`) and writes `true`; dispatch only resumes at P+1. Safe
  but one phase of idle capacity.
- **Freeze direction**: frozen soil is produced by agronomy, then the machinery
  guard pauses the order *after* the scheduler progressed it - a post-hoc stop,
  not a same-tick prevention. The pause is real (`machinery-system.ts:540-549`)
  but the work hours and costs are already booked.
- **Rain/saturation direction**: climate updates weather at slot 1, but soil
  water is settled by agronomy at slot 4; the scheduler cannot see the new
  saturation in P.

## What does hold in the same tick

- `scheduler -> agronomy`: agronomy reads `state.workOrders` written by the
  scheduler (`agronomy.ts:1446`, `1654`, `1662`, `1685`).
- `scheduler -> machinery`: machinery consumes this tick's progressed orders
  (`machinery-system.ts:328-374`).
- `agronomy -> machinery/livestock/apiary/aquaculture/labor/markets/finance`:
  all run after slot 4 and read the settled fields.
- `climate/events -> scheduler/agronomy`: both producers run first.

## Verdict

The same-tick producer-before-consumer guarantee **does not hold** for
`scheduler <- agronomy` trafficability. It does hold for the later consumers.
The inversion is bounded to one phase and is not a wiring accident: the order
is deliberate (`lat.md/simulation.md:21`) and the mutual dependency
(scheduler writes work orders agronomy reads) means the correct fix is a
read-time derivation or a split agronomy pass, not a slot swap.

## Fix

See `findings-and-fixes.md` SO-01. In short: one `effectiveFieldTrafficable`
helper (live soil + flood + drainage + order override) used by scheduler,
booking tools and observation; keep the persisted flag as an advisory stamp
with a real writer tick.
