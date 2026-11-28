# Stage 5 — Wind-chill danger: do dangerous thresholds surface before losses?

Purpose: verify `coldStressIndex`/`stressIsDangerous` reach the agent and the tick. **Verdict: thresholds real; relief factors duplicated.**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `livestock-tick.ts:205-216` computes `coldStressIndex(tMinC, windMs)`, checks `stressIsDangerous(windChillC, 'cold')`, and adds a health/mortality penalty with inline wind-cut literals 0.1/0.35/0.6 (M5) `[source-verified]`.
- `shelterThermalRelief` publishes matching cold factors (`livestock-ration.ts:963-1004`) `[source-verified]`.
- `get_herd_status` weather is regime-blind (H2) `[source-verified]`.

## What works

Dangerous wind-chill is detected and produces real health/mortality effects in the tick, with shelter reducing the added penalty.

## What is broken or missing for an AI agent

- **M5:** two authorities for shelter wind-cut factors can drift `[source-verified]`.
- **H2:** the agent's warning can be computed from neutral weather, understating danger in a cool regime `[source-verified]`.

## How to fix

Use `shelterThermalRelief(...).coldFactor` and share regime-aware weather. See `findings-and-fixes.md` M5, H2.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
