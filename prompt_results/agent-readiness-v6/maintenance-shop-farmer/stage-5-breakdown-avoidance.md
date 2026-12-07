# Stage 5 — Breakdown avoidance

Goal: trace `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`
(`machineGrounded`) and cold-start risk through `createMachinerySystem`; verify the active
caller, fuel/terrain/calibration uplifts, breakdown pauses, ready-tick return and no
hidden auto-resume.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | machinery Night pass in `createMachinerySystem` |
| Reachable | Pass | condition/hours accumulate from real work orders |
| Executed | Pass (source) | `applyMachineWear`, `breakdownHazard`, `rollBreakdown` are live in the fleet pass (current notes; `machinery-system.ts` imports them) |
| Effective | Pass (source) | `machineWorkRateFactor` returns 0 below `GROUNDED_CONDITION`; grounded machines cannot progress |
| Observable | Pass | breakdown notices, `outOfService`, `readyTick` |
| Settled/durable | Pass (source) | condition writes route through `withRecomputedResale` (`src/farmbench/engine/machinery.ts:541-554`) |
| Repeatable | Pass | seeded per-machine rolls |

## Trace

- **Engine mutation:** condition loss, breakdown state, `readyTick`.
- **Canonical write:** `withRecomputedResale` is the sole condition-write site; callers
  include wear (`machinery.ts:295`), repair (`:454`), fire damage (`:2378`), harvest loss
  (`crop-completion-harvest.ts:316`) and event damage (`events.ts:1029`).
- **Cold start:** `coldStartFailureRisk` and `COLD_WEAR_MULTIPLIER`/`COLD_START_UPSET_PCT`
  are live per current notes.
- **Ready-tick return:** machine returns when `readyTick` passes; no auto-resume of paused
  work orders beyond the documented re-validation.
- **Source symbols:** `applyMachineWear`, `breakdownHazard`, `rollBreakdown`,
  `machineGrounded`, `withRecomputedResale`.
- **Evidence class:** source-verified for the value-write path; breakdown roll callers
  confirmed by import/usage, not runtime.

## Note on MSH-12

The prior MSH-12 lead (event damage left pre-damage NAV) is **resolved in current code**:
event damage now writes through `withRecomputedResale(machine, 0, {...})`
(`src/farmbench/engine/events.ts:1029-1032`). Recorded as verified, not a finding.

Verdict: **fully functional (source)** for the wear/value path. Runtime: not re-probed.
