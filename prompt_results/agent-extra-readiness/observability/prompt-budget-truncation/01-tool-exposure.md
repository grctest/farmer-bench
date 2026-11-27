# 1. Tool exposure — observe and enabling tools in a scripted run

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/tools/registry/observe.ts:297-324` — `get_observation` phase `*`.
- `src/farmbench/providers/scripted.ts:52-123` — `ScriptedProvider` replays turns and records every `ProviderRequest`; `MockProvider` (`mock.ts:14-61`) is the zero-latency cross-check.
- `src/farmbench/providers/prompt.ts:253-295` — enabling tools are curated from the observation before the 200-name cap.

## What works

- Deterministic adapters require no model credentials and exercise the same prompt builder.

## What is broken or missing for an AI agent

- No runtime `--seed 1` season was executed (bun unavailable); this stage is source-verified only.

## Fix

- Run the published `ScriptedProvider` season probe in an environment with bun for a runtime cross-check.

