# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/48` §3.1 requires `get_herd_health_status` to expose due tasks, coverage, care ages and neglect flags, with enabling tools before an outbreak.

## Current state

**Works.** `get_herd_health_status` (`src/farmbench/tools/registry/herd-health.ts:92-116`) returns per-herd `tasks`, `due`, `coveragePct` and the default herd id; its description now states the first-herd default (PHH-9 FIXED; probe `herdId:'H-001'`). Health tools are livestock-gated (`src/farmbench/tools/registry.ts:458-487`) and fallback schemas expose `kind`/`task`/`operatorSkill`/`herdId`.

**Broken/missing.** PHH-2/PHH-5 residual: `coveragePct` is cosmetic and most diagnostic results are read only by this status tool; probe reported `coveragePct:100` with no downstream effect. No health/care alert in `buildObservation` with an enabling tool, and no health levers in `CORE_TOOL_ARGUMENTS` (PHH-10).

## Fix

Wire coverage/results into disease/welfare paths and add graded health alerts + prompt cheat-sheet entries.

## Verdict

Orientation is readable and its default documented; the numbers shown still do not drive anything.
