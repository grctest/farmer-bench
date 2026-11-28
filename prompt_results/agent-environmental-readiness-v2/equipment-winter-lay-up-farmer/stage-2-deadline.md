# Stage 2 — Deadline

Question: is the freeze threshold known early enough to act, and signalled?

## Design intent

`lat.md/season-workflows.md` defines end-of-season close-out and freezing-season timelines.

## What works (source-verified)

- `machinery.ts#isFreezingSeason` (`:1248`) is temperature-driven with calendar fallback; the tool's dry-run returns `daysUntilFreeze` (`:1223`).

## What is broken / missing for an AI agent

- `daysUntilFreeze` is computed only for dry-run previews (F-03), not for live calls or status, so an agent cannot schedule lay-up ahead of the freeze from the normal tool surface.

## How to fix

Compute and publish `daysUntilFreezingSeason` in `get_machinery_status` and honour the argument on live lay-up calls.
