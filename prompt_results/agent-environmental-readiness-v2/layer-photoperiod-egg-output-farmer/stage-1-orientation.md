# Stage 1 - Orientation

Does the flock readout expose light hours, lay multiplier and molt state before production is counted?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | Photoperiod, lay multiplier, molt state and recovery remaining are exposed; the age/clock factor is not. |
| Reachable | Yes | Herd status and observation include the poultry block. |
| Executed | Read-only | No mutation in this stage. |
| Effective | Partial | The agent can see light and molt, but not why the age factor moves the multiplier. |
| Observable/recoverable | Yes | `manage_poultry action=light` and `action=molt` are named. |
| Settled/durable | N/A | Read-only. |
| Repeatable/economical | Yes | Reads are free. |

## Per-stage trace

- **Tool/schema:** `get_herd_status` / `get_observation` poultry block; `manage_poultry action=status`.
- **Registration/availability:** read-only observe/livestock entries (`lat.md/tool-catalog.md:15`, `21`).
- **Handler:** `poultryFlockObservation` (`src/farmbench/engine/poultry.ts:821`); `layerProductionFactor` (`src/farmbench/engine/poultry.ts:507`); `eggLay`/`flock` projection in `src/farmbench/engine/observe-alerts.ts:3128-3149`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** not applicable.
- **Persisted state/invariants:** `PoultryBatchState.photoperiodHours`, `shellQualityPct`, `moltYearIndex`/`moltDay`, and `PoultryCycleState.moltCount` (`src/farmbench/engine/state/herd-state.ts:400-420`).
- **Observation/alert:** `eggLay` publishes uncollected eggs, laying head and `layMultiplier`; `flock` publishes photoperiod, days to molt, molt recovery and the enabling tool (`src/farmbench/engine/observe-alerts.ts:3133-3147`). Alerts flag molt, low shell quality and light below 14 h (`src/farmbench/engine/poultry.ts:790-814`).
- **Ledger/NAV:** none in this stage.
- **Source symbols:** `poultryFlockObservation`; `layerProductionFactor`; `poultryNextActions`.
- **Evidence class:** source-verified.

## What works

The agent can see the persisted light hours, the current lay multiplier, whether a molt is active, and how many recovery days remain, plus the next action to call.

## What is broken or missing

`poultryFlockObservation` does not publish the age/clock factor even though `layerLayMultiplier` multiplies by it, and it reads only the first laying/rearing batch. A flock with several batches gets a status row that describes one of them. Finding `ENV75-L1`.
