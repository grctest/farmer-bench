# Findings and fixes

Ranked by severity. Counts: Critical 0, High 0, Medium 1, Low 2.
Evidence classes: source-verified unless stated. Runtime: not re-probed.

---

## F03-1: Empty fleet falls back to a stale session snapshot (Medium)

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
  (lines 374-377), `src/farmbench/runner/dispatcher.ts#createSession` (lines 395-404)
- Why: `machines` is `state.machinery.machines.length > 0 ? serviceable.length -
  grounded : base.machines`. The dispatcher passes the resources computed once at
  session creation as `base` (`dispatcher.ts:404`), so after the agent sells or
  loses the last machine the empty fleet returns the old, larger count. That is
  a phantom slot, contradicting `lat.md/scheduler.md#Capacity`
  ("never a phantom slot").
- Exact fix: when the state has a machinery array but no owned machines, fall
  back to `DEFAULT_CAPACITY_RESOURCES.machines` (the published floor) or 0, not
  to the caller's base. Keep `base` only for callers with no state at all, e.g.
  `machines: state.machinery.machines.length > 0 ? ... : (state.machinery === undefined ? base.machines : DEFAULT_CAPACITY_RESOURCES.machines)`.
- Positive regression: buy 3 machines, then sell all 3; `get_action_capacity`
  reports at most the published floor, not 3.
- Negative regression: a caller with no state still gets
  `DEFAULT_CAPACITY_RESOURCES.machines`.

---

## F03-2: Published crew/truck defaults are never used (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`
  (lines 78-82), `#capacityResourcesForState` (lines 368-388)
- Why: `crew` is always `1 + employed` and `trucks` is always
  `serviceableTrucks`; the returned object spreads `base` then overwrites both
  fields unconditionally. Only `machines` can read `base`. So the published
  `crew: 2` / `trucks: 1` defaults have no effect on any derived call.
- Exact fix: either document that the constant only applies to callers that
  bypass derivation, or use it explicitly for the no-state/no-fleet cases so the
  published floor is real.
- Positive regression: a state with no labour seam and no fleet reports the
  documented floor.
- Negative regression: a farm with 2 hands and 1 truck reports 3 crew and 1
  truck (unchanged).

---

## F03-3: Dead `phaseCapacity` call at session creation (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/dispatcher.ts#createSession` (lines 395-398)
- Why: `phaseCapacity(sessionRun.state.clock, capacityResourcesForState(...))`
  is called for its return value being discarded. It performs validation work
  but stores nothing; the real capacity is recomputed in `runScheduler` and the
  capacity tool.
- Exact fix: delete the call, or store its result on the session if it was meant
  to seed an initial readout.
- Positive regression: session creation has no unused computation and behaviour
  is unchanged.
- Negative regression: invalid resource input is still rejected where it
  matters (the scheduler/tool path).
