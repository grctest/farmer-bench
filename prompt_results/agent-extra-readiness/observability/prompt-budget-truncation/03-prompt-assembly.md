# 3. Prompt assembly — alerts, deadlines, tool line

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/providers.md#Prompt module` — `buildDayPrompt` renders alerts, deadlines and an `Available tools:` line, with a compact core-tool cheat-sheet and protocol rules.

## Evidence

- **source-verified** — `src/farmbench/providers/prompt.ts#buildDayPrompt` renders `Available tools: ${visibleToolNames(...).join(', ')}.` at line 447; `PROMPT_TEMPLATE_HASH`/`PROMPT_TEMPLATE_VERSION` pin identity.
- **source-verified** — `visibleToolNames` (lines 253-295) pushes enabling tools from severity-ranked alerts, deadlines and notices before expansion/tail names, capped at `MAX_PROMPT_TOOL_NAMES = 200` (line 175). `MAX_PROMPT_ALERTS = 25` (line 178).

## What works

The pre-trim prompt carries deadlines, alerts and a curated tool line with decision-critical enabling tools first.

## What is broken / missing

The tool line is rendered inline before trimming, so a later hard-floor cut can truncate it (stage 6/PB-03). The native tool schemas carry the full surface even when the text line is capped at 200 names.

## Fix

Render the critical tool line after the hard-floor head cut (stage 6 fix).
