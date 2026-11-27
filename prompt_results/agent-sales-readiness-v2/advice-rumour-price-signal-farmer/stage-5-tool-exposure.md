# Stage 5 — Tool exposure

WORKS: both registries are live in the dispatcher..

## What works

- `infoAdviceToolEntries` is registered at `tools/registry.ts:135` and `infoValueToolEntries` at `:137`; `get_advice`, `get_value_of_information`, `get_input_market` and `sell_spot` are in the public surface.
- `advanceAdviceNight` runs in the nightly finance composer (`finance-system.ts:145-146`), so delivered signals are reachable in a normal 365-day run.

## What is broken or missing for an AI agent

- `infoValueToolEntries` is a read-only value estimator: it scores forecast/advice accuracy but executes no sale (`info-value.ts:34-68,108-119`). Treating it as a decision tool is an agent-facing trap.

## How to fix

- Label `get_value_of_information` explicitly advisory-only in its description and observation hint.

## Evidence

- Source-verified: `tools/registry.ts:135-137`; `finance-system.ts:145-146`; `info-value.ts:34-68,108-119`; `info-advice.ts:201`.

Lens: Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

Persona: Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.
