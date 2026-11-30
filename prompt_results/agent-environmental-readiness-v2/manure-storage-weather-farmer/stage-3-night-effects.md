# Stage 3 — Night effects

Purpose: check storage is a Night system with cash and labour consequences. **Verdict: working**

## Design intent

`lat.md/environmental-systems.md#Waste handling` (overflow and disposal). [committed-artifact]

## Source verification

- `finance-system.ts:147` calls `advanceManureStorageNight` in the shared Night sweep.
- `manure-storage.ts:522-548` one overflow fine per mark; `:558-599` cure after required turns and days, booking `COMPOST_CURE_LABOUR_HOURS`.
- `turnCompost:869-881` books `COMPOST_TURN_LABOUR_HOURS`.

## What works

Overflow is fined and notified, marks clear when freeboard recovers, and curing is a persisted state change with labour accounting.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: advanceManureStorageNight (finance-system.ts:201) charges overflow and cures compost with turn labour.
