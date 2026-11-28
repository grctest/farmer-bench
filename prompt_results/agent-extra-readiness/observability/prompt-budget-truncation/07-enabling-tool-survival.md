# 7. Enabling-tool survival in the tool line

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/providers.md#Prompt module` — the cheat-sheet names `machine_id`/`operator`, `activate_work_order`, `repair_machine`, reflection and Night pre-commitment rules.

## Evidence

- **source-verified** — `src/farmbench/providers/prompt.ts#visibleToolNames` (lines 253-295): `pushActionable` runs over severity-ranked alerts, then deadlines, then notices, then due herd care, all before `EXPANSION_TOOL_NAMES`/profit-lever tools and the tail; the merged list is sliced to 200 names. A tool named by a deadline or alert therefore leads the slice.
- **source-verified** — the resident stale claim "deadlines are not a protected slice" is contradicted by this ordering (PB-04, resolved).

## What works

The enabling tool for the nearest deadline is deliberately front-loaded into the 200-name text line, and native schemas carry all tools.

## What is broken / missing

Only the hard-floor head cut (PB-03) can still truncate the line; no separate enabling-tool loss was found.

## Fix

Apply the stage-6 head-cut fix; no separate change needed here.
