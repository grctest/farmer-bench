# 7. Enabling-tool survival in the tool line

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/providers/prompt.ts:253-295` — alerts, deadlines and notices contribute `enablingTool` first; expansion and tail names fill the remaining 200 slots.
- `prompt.ts:447` — rendered in `Available tools:` before trimming.

## What works

- The tool named by a deadline (e.g. `activate_work_order`, `repair_machine`) is prioritised over generic tools.

## What is broken or missing for an AI agent

- At the hard floor the head cut can truncate the line (PB-03).

## Fix

- Apply PB-03 and re-test with 200+ available tools.

