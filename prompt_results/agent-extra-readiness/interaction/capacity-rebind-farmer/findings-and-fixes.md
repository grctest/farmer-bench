# Findings and fixes

Ranked by severity. Counts: Critical 0, High 0, Medium 0, Low 3
(enhanced; originally Medium 1, Low 2).
Evidence classes: source-verified unless stated. Runtime: not re-probed.

---

## F03-1 (Medium -> Low): Empty fleet falls back to the published machine floor

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
  (lines 374-377), `src/farmbench/runner/dispatcher.ts#createSession` (lines 380, 436)
- Why: `machines` is `state.machinery.machines.length > 0 ? serviceable.length -
  grounded : base.machines`. The dispatcher stores the caller-supplied
  `capacityResources` (default `DEFAULT_CAPACITY_RESOURCES`, `machines: 1`) on the
  session (`dispatcher.ts:380`, `:436`) and passes it as `base`
  (`dispatcher.ts:1440-1443`), so after the agent sells or loses the last machine
  the empty fleet returns the published floor of 1 machine slot. That is a
  phantom slot, contradicting `lat.md/scheduler.md#Capacity` ("never a phantom
  slot"), although the same section also calls `DEFAULT_CAPACITY_RESOURCES` a
  "machine floor".
- Correction: the original "stale session snapshot ... old, larger count" claim
  is wrong. `createSession` does not compute or snapshot owned machines:
  `dispatcher.ts:395-398` calls `phaseCapacity` only for its validation side
  effect, and every live caller passes `undefined` for `capacityResources`
  (`runner/play.ts:115`, `runner/scripted.ts:263`,
  `runner/dispatcher-scripted.ts:74`, `season/attempt.ts:450`), so `base` is the
  constant floor (1), never the fleet size at session start. Re-graded Medium ->
  Low because the phantom slot is a single documented floor, not a stale fleet
  count.
- Exact fix (improved): if the intent is truly no phantom machine slot, return 0
  for a state that has a machinery array but no owned machines:
  `machines: state.machinery.machines.length > 0 ? serviceable.length - grounded : (state.machinery === undefined ? base.machines : 0)`.
  Alternatively document the machine floor explicitly and close the doc
  conflict.
- Positive regression: buy 3 machines, then sell all 3; `get_action_capacity`
  reports 0 machine hours, not 1.
- Negative regression: a caller with no machinery state still gets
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
- Re-verified: `capacity.ts:78-82`, `:372`, `:381` (source-verified) - `crew` and
  `trucks` are still overwritten unconditionally; only `machines` reads `base`.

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
- Re-verified: `dispatcher.ts:395-398` (source-verified) - the `phaseCapacity`
  return value is still discarded; only its RangeError validation side effect is
  observed.

---

## Enhancement pass summary

- F03-1: Corrected (Medium -> Low) - the empty-fleet fallback returns the
  published constant floor (1), not a stale snapshot of the owned fleet; the
  improved fix targets the real phantom slot.
- F03-2: Confirmed - `crew`/`trucks` defaults are still dead for derived calls.
- F03-3: Confirmed - the session-creation `phaseCapacity` call is still
  result-discarding.
- Invalidated: none. New findings: none (the surrounding capacity derivation was
  re-read; no additional defect met the evidence standard).
- Counts: confirmed 2, corrected 1, invalidated 0, new 0.
