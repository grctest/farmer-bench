# Stage 6 — Hazards: condition drift and heat-hazard warnings before losses

Purpose: verify warnings precede heat losses. **Verdict: warnings exist but can be truncated.**

## Design intent

`lat.md/nutrient-herd-detail.md#Body condition and hazards`:47; `lat.md/environmental-systems.md#Worker safety`:31.

## Source verification

- `livestock-tick.ts:236-253` applies heat to thermal health/mortality; `livestock-husbandry.ts:214-248` appends heat notices `[source-verified]`.
- `livestock-husbandry.ts:577` slices notices to 3, so appended heat notices can be dropped (M2) `[source-verified]`.
- `get_herd_status` regime-blindness (H1) means the warning can be computed from neutral weather `[source-verified]`.

## What works

Heat-driven condition drift and mortality are applied in the nightly herd pass with notice codes the agent can read through `get_observation`.

## What is broken or missing for an AI agent

- **M2:** a 3-notice cap can hide the very warning that precedes a loss `[source-verified]`.
- **H1:** the warning source tool may use the wrong weather regime `[source-verified]`.

## How to fix

Prioritise mortality-causing notices and make `get_herd_status` regime-aware. See `findings-and-fixes.md` M2, H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
