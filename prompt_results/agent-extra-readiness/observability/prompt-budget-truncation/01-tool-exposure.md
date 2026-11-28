# 1. Tool exposure — observe and enabling tools in a scripted run

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/providers.md#Session loop` — the provider day loops phases and rounds with prompts from `buildDayPrompt`; `lat.md/tools.md#Observations` — the observation carries alerts, deadlines and enabling tools.

## Evidence

- **source-verified** — `src/farmbench/providers/prompt.ts#providerToolsForSession` projects phase-available schemas; `src/farmbench/providers/scripted.ts#ScriptedProvider` and `src/farmbench/providers/mock.ts#MockProvider` are the deterministic adapters.
- **source-verified** — `src/farmbench/tools/registry.ts#availableToolsForState` plus `src/farmbench/providers/prompt.ts#visibleToolNames` supply the text tool list.
- **runtime-probed** — `bun src/farmbench/cli.ts smoke --seed 1` → `smoke_completed`, four phases advanced, final clock day 2/morning, state hash `e4f7b0d0…`. The fixed-seed deterministic path is callable in this environment.

## What works

Observe tools and enabling tools are registered, phase-routed and projectable into a scripted run without a live provider.

## What is broken / missing

No tool-exposure defect for this stage. The scripted season artifact (`transcript.json`) was not captured in full here; the smoke probe confirms plumbing only.

## Fix

None for this stage.
