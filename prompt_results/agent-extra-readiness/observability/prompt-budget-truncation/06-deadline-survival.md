# 6. Deadline survival of the only approaching deadline

**Verdict: PARTIAL**

## Evidence

- No `deadlines` trim step exists (`prompt.ts:479-617`).
- `prompt.ts:321-328` — floor fallback re-emits `deadlines.slice(0,5)` with `daysUntil`, `dueDay`, `enablingTool`.

## What works

- The nearest deadline survives normal trimming and the floor path.

## What is broken or missing for an AI agent

- Deadlines beyond the fifth are dropped at the floor (PB-03).

## Fix

- Apply PB-03.

