# 6. Deadline survival — the only approaching deadline

**Verdict: PARTIAL (source-verified).**

## Contract / docs

`lat.md/providers.md#Prompt module` — deadline lines and their enabling tools must remain usable in the final text prompt.

## Evidence

- **source-verified** — no `deadlines` trim step exists (`prompt.ts:482-620`); deadlines survive normal ordered trims.
- **source-verified + defect** — `src/farmbench/providers/prompt.ts#truncatePromptToFloor` (lines 303-334) re-emits `deadlines.slice(0, 5)` and `criticalAlerts.slice(0, 8)`, then takes `head = prompt.slice(0, budget - needed)`. A sixth approaching deadline is dropped at the hard floor, and the head cut can truncate the already-rendered `Available tools:` line (line 447).

## What works

Under ordinary overflow (trim steps suffice) every deadline and its enabling tool survives.

## What is broken / missing

At the hard floor only the first five deadlines survive (PB-03); a busy late-season day with a sixth deadline loses it, and the tool line may be cut mid-list.

## Fix

Widen the floor slice to all deadlines within `NEAR_TERM_DEADLINE_DAYS` or at least the nearest eight, and render the critical tool line after the head cut.
