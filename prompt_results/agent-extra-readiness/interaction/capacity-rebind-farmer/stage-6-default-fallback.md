# Stage 6: Default fallback

Trace `DEFAULT_CAPACITY_RESOURCES`: are the defaults a fallback, not a value
frozen into the session that overrides live state?

**Verdict: Partially functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | No direct tool |
| Registration/availability | Imported by systems assembly and dispatcher |
| Handler | `DEFAULT_CAPACITY_RESOURCES` (`engine/scheduler/capacity.ts:78-82`) |
| Engine mutation | None |
| Scheduler/Night caller | Passed as the base when no session resources exist (`dispatcher.ts:380`, `systems.ts:173`) |
| Persisted state/invariants | Not persisted |
| Observation/alert | Indirect via capacity readout |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` |
| Evidence class | source-verified |

## What works

- For a farm with no machines, `base.machines` supplies the published floor
  (`capacity.ts:374-377`).
- Crew and trucks are always recomputed, so a stale base cannot preserve a
  phantom crew or truck slot.

## What is broken or missing

- The machine fallback uses whatever `base` the caller passed. In a live session
  that base is the snapshot computed at session start
  (`dispatcher.ts:395-404`), not `DEFAULT_CAPACITY_RESOURCES`. After selling the
  last machine, `state.machinery.machines.length === 0` so the stale snapshot
  count is returned as phantom machine slots (F03-1).
- `DEFAULT_CAPACITY_RESOURCES.crew` and `.trucks` are never consulted by
  `capacityResourcesForState` (always overwritten), so the published defaults
  only matter to callers that bypass derivation (F03-2).

## Fix

See F03-1/F03-2.
