# Stage 3 — Scheduling (v4)

## Intended behavior

`prompts/27-irrigation-water-rights-farmer.md` §3.3 asks for stage-weighted demand, well-capacity bounds, irrigation windows and energy cost per pass.

## Current state

**Works (source-verified, runtime not re-probed).** `irrigate_field` creates an active, auto-bound work order enforcing the annual right and well capacity; stage weight, pivot uniformity and setback shape delivered water, and completion writes `lastIrrigationYearIndex`/`lastIrrigationDay`, `usedMl`, an irrigation event and a utilities/cash electricity posting (`src/farmbench/engine/water-rights.ts:840-1080` region). `irrigationWindowAdvice` is available per crop/stage (`registry/water.ts:81-85`). The water-date invariant fix (IW-10) is present (`water-rights.ts:89`, `:879-880` region).

**Broken/missing.** No scheduling defect remains. IW-06 residual means the window advice is on `get_water_status` rather than `get_field_status`.

## Fix

None for settlement; see IW-06 residual for observability.

## Verdict

Scheduling is reachable, capacity-bounded and settles real water and energy state.
