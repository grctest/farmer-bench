# Stage 7 — Daily chores (fish pond, rerun3)

Verified current: `CARE_TASK_SPECS.pond` exists and `careForFishPond` charges 500¢ and stamps care, but no qualified worker is bound. Verdict: mostly functional (FP-02).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Care task spec | `engine/care.ts#CARE_TASK_SPECS.pond` | source-verified | pass |
| Handler charge | `animal-enterprises.ts#careForFishPond` posts 500¢ feed/cash once | source-verified | pass |
| Persisted effect | health +10, lastCareDay, ration stamp | source-verified | pass |
| Worker binding | no `workerAvailable` call in handler | source-verified | FP-02 |

## Full trace

- **Tool/action:** `care_for_fish_pond`.
- **Handler:** charges once, mutates pond health/ration; blocked/skipped care is recoverable.
- **Night:** care trajectory affects survival/growth.

## Findings / now-fixed

- FP-02 (Medium): bind a qualified worker before posting 500¢.
- Now-fixed: care does change the pond trajectory; no duplicate charge path.
