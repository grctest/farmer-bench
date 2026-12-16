# Stage 4 - Danger flags

## What works (source-verified)

- `stressIsDangerous(index, kind)` is the single predicate for cold, and the heat band has `heatStressDanger`.
- The tick consumes the cold danger flag, and the breeding path consumes the heat THI margin (`thiConceptionPenalty`).
- The observation and foundation read project both flags per herd.

## Gaps for an agent

- The heat flag has two disagreeing authorities (stage 2) - the strongest single defect in this lens.
- Flags are boolean and instantaneous: no "danger in N hours/days" projection from the forecast, so early warning is limited to today (Medium).
- The flags carry no enabling tool in the observation, so a text-only agent must know the mitigation tools itself.

## Fix

Resolve one heat rule, add a 1-3 day forecast margin (using the bounded forecast), and attach `manage_livestock`/`manage_water_ops` as enabling tools when a flag is set.

## Verdict

**Reachable but inconsistent**.
