# 3. Prompt assembly — alerts, deadlines, tool line

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/providers/prompt.ts:347-460` — `buildDayPrompt` renders the observation through `render` before any trim.
- `prompt.ts:447` — `Available tools:` uses `visibleToolNames(...)`.
- `prompt.ts:308-329` — critical alert/deadline payload is a separate floor fallback.

## What works

- Decision-critical content is rendered before trimming and re-emitted at the floor.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

