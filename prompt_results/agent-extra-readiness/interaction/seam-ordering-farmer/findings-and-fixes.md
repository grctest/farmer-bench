# Findings and fixes - seam ordering

Ranked Critical / High / Medium / Low. Every finding is source-verified by
`file:symbol` with its live-caller chain. No dispatcher probe was run in this
batch (runtime not re-probed); where the prompt asks for a fixed-seed probe, the
probe design is given instead. Fixed setup for any future probe: `--seed 1`,
standard realism ruleset, standard diversified farm, 365 days.

Counts: 0 Critical, 1 High, 2 Medium, 4 Low.

---

## SO-01 - Scheduler consumes trafficability that agronomy produces later in the tick

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** order `src/farmbench/engine/tick.ts:33-50` (scheduler index 3,
  agronomy index 4); producer `src/farmbench/engine/agronomy.ts:1430-1444`,
  `1534`; consumer `src/farmbench/engine/scheduler/index.ts:965-968`,
  `1235-1238`, `1724-1727`, `1803-1806`, `623-635`; live driver
  `tick.ts:87-120`, `facade.ts:344`, `phase-advance.ts:116`.
- **Why:** every tick runs scheduler before agronomy, and the scheduler reads
  `field.trafficable`, which only agronomy writes during a season. At phase P
  the scheduler therefore sees the value from agronomy's P-1 pass. Events and
  weather for P are already in the state (slots 1-2) but not yet reflected in
  the flag. A flood that starts in P is worked for one phase; a field reopened
  by tile drainage idles for one phase. A hand-built case and the fixed-seed
  probe design are in `06-same-tick-dependency.md`.
- **Exact fix:** introduce one shared read-time helper
  `effectiveFieldTrafficable(state, field, completedClock)` that derives
  trafficability from live soil (`soil.ts:677`), the active flood event
  (`events.ts:460`), drainage reopen (`tile-drainage.ts:387`) and the
  order-level override (`scheduler/index.ts:613`), and use it at the five
  scheduler gates. Keep the persisted flag as an advisory stamp. Alternative:
  split agronomy into a pre-scheduler trafficability system and a
  post-scheduler crop/pest system (do **not** simply swap slots - agronomy
  reads `state.workOrders` at `agronomy.ts:1446`, `1654`, `1662`, `1685`).
- **Positive regression:** with a flood active at tick T, no order progresses
  on that field in T (order `lastProgressTick` never equals the event
  `startTick`).
- **Negative regression:** on dry, warm ground with no active event, dispatch,
  pause and resume decisions are unchanged for the same seed.

---

## SO-02 - `trafficableSourceTick`/`trafficableAsOf` are stamped from the read clock, and some fields never refresh

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** docs `src/farmbench/engine/observe.ts:960-964`; stamp
  `observe.ts:3736-3737`; skip set `src/farmbench/engine/agronomy.ts:1301-1308`;
  field record `src/farmbench/engine/state/field-state.ts:47`.
- **Why:** the field is documented as the tick/phase of the agronomy pass that
  last wrote `trafficable`, but the builder writes the current clock at read
  time. Nothing in agronomy writes either field (`grep trafficableSourceTick`
  over `src/` returns only `observe.ts`). Energy-use, fully committed, pond and
  conservation fields are skipped by agronomy and keep an arbitrarily old flag
  under a fresh-looking stamp. An agent cannot tell stale from fresh.
- **Exact fix:** when agronomy writes `trafficable` (`agronomy.ts:1534`), also
  persist `trafficableSourceTick: completedClock.ticks` and
  `trafficableAsOf: year:day:phase`; observation copies them. For skipped
  fields, either refresh the flag or mark it `not-applicable`. If not
  implemented, rename to `observedAtTick`/`observedAt` and drop the writer
  claim.
- **Positive regression:** after an agronomy pass at tick 40 and a read at tick
  44, the field reports 40, not 44.
- **Negative regression:** a field never touched by agronomy reports a defined value (or omits the fields) without throwing.

---

## SO-03 - Manual resume path and resume advisor ignore trafficability while the automatic Night path checks it

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/scheduler.ts:1530-1549`
  (`resumeContextFor` passes `workWindowGate(state, 'outdoor')` with the
  default `trafficable = true`), used by `resume_work_order` (`1297`, `1373`,
  `1437`) and `get_work_order_resume` (`1161-1219`); automatic Night path with
  the trafficability-aware gate `scheduler/index.ts:1724-1727`, `1735`.
- **Why:** `workWindowGate(state, 'outdoor')` defaults to trafficable, so the
  advisor reports `allowed: true` on a flooded field, and `resume_work_order`
  reactivates an order the next scheduler tick will pause again. The agent gets
  a contradictory read and wastes a resume/pause cycle; the automatic path
  would have held with `FIELD_NOT_TRAFFICABLE`.
- **Exact fix:** in `resumeContextFor`, resolve the order's field and pass the
  same gate the tick uses (`workWindowGateForDispatch(state, order, field,
  state.clock)`), and include `field` in the `ResumeDecisionContext`.
- **Positive regression:** on a field with `trafficable: false`, both the
  advisor and the resume tool report/refuse with `FIELD_NOT_TRAFFICABLE` and an
  enabling tool, matching the next tick.
- **Negative regression:** on a trafficable field the resume decision and
  telemetry are unchanged.

---

## SO-04 - Queued orders on untrafficable fields are skipped silently

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scheduler/index.ts:1233-1240` (queued
  dispatch `continue`); contrast the active path's notice at `975-995`.
- **Why:** a queued order whose field is untrafficable is skipped every pass
  with no notice, no pause reason and no enabling tool. The agent sees a queued
  order that never dispatches, and the resume advisor (SO-03) does not explain
  it either.
- **Exact fix:** on the queued skip, either pause the order with reason
  `field not trafficable` and an enabling tool (`install_tile` /
  `advance_one_day`), or emit a once-per-day `WORK_ORDER_HELD` notice keyed by
  order id.
- **Positive regression:** a queued order on an untrafficable field produces one bounded notice naming the reason and tool.
- **Negative regression:** dispatch order and costs for trafficable fields are unchanged.

---

## SO-05 - Field-level `trafficOverride` is read but never written

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** read `src/farmbench/engine/agronomy.ts:1440-1444` (via
  `as unknown as` cast); declaration
  `src/farmbench/engine/state/field-state.ts:48`; no writer in `src/`
  (`grep trafficOverride` - every writer sets the work-order override,
  e.g. `registry-work-orders.ts:578`, `853`, `1115`).
- **Why:** the branch is dead state, and the cast hides that the property is
  not part of the field contract used elsewhere. An agent cannot set it, and it
  never affects a run.
- **Exact fix:** either wire a tool action that sets it (with an invariant
  bound and a notice) or delete the branch, the cast and the optional field.
- **Positive regression:** if wired, `set_field_traffic_override` is visible in state and survives reload.
- **Negative regression:** no run changes when the seam is removed.

---

## SO-06 - One field row can mix the cached flag with a live-soil reason

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observability.ts:590`, `641`;
  `src/farmbench/engine/observe-views.ts:1904-1908`.
- **Why:** `trafficable` comes from the persisted flag (last agronomy pass)
  while `trafficabilityReason` is recomputed from live soil at read time. The
  two can contradict each other, and no basis label says which gate uses which.
- **Exact fix:** derive both from one helper (SO-01's
  `effectiveFieldTrafficable`) or add explicit `cached`/`live` basis labels.
- **Positive regression:** a row never reports `trafficable: true` with reason `saturated` (or vice versa) without a basis label.
- **Negative regression:** healthy fields report the same values as today.

---

## SO-07 - Resume conditions draw un-regimed weather while agronomy uses the climate regime

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scheduler/index.ts:568-610`
  (`dailyWeather(seed, clock.day)` at `575-580`, `588`); producer side
  `agronomy.ts:1238-1243` via `weather.ts:1974-1986`.
- **Why:** under a persisted drought/wet/heat regime, the resume gate's
  `rainNextTicks` and soil gates are computed from the neutral weather curve,
  not the weather the simulation will apply, so an order can hold or resume for
  the wrong reason.
- **Exact fix:** resolve weather through `weatherForRunDay` with
  `state.climate` and `completedClock` in `observedConditionsForOrder`.
- **Positive regression:** with a wet regime active, `rainNextTicks` matches the agronomy weather for the same days.
- **Negative regression:** with no climate regime the values are identical to today.

---

## Non-findings / verified sound

- Canonical order is a fixed total order and is enforced on every tick
  (`tick.ts:144-163`); the exact-set assertion prevents silent subsets
  (`tick.ts:127-141`).
- The tick driver has no phase-specific reordering (`tick.ts:87-120`).
- Determinism design is sound: stateless addressed draws, canonical hashing, no
  wall-clock or `Math.random` in the engine (`lat.md/simulation.md:25-31`).
- Later consumers of agronomy (`machinery`, `livestock`, `apiary`,
  `machinery-system.ts:1115`) see the fresh flag in the same tick.
