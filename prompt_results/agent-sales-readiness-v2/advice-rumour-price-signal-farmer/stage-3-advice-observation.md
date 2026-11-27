# Stage 3 — Advice observation

WORKS: noise and bias shape a published, bounded signal..

## What works

- `adviceObservation` pulls truth toward `source.bias` and scales noise by `1 - accuracy`, rounds to 2dp and publishes a coarse 0.25-bucket error band from published parameters only (never the realized draw) (`info-network.ts:315-354`).
- `makePendingAdviceRequest` captures seed-derived noise and fidelity at request time (`market-advice.ts:287-317`); `advanceAdviceNight` resolves due requests from engine truth (`market-advice.ts:318-397`).

## What is broken or missing for an AI agent

- The immediate `get_advice` read is explicitly provisional and non-decision-usable; only a later `signalRef` can move a sale. An agent that sells on the immediate value gets no effect.

## How to fix

- Keep the staging rule but report it in the observation payload with an `enablingTool` to re-read after the due day.

## Evidence

- Source-verified: `info-network.ts:315-354`; `market-advice.ts:287-397`; `lat.md/marketing-channels.md:35-41`.
- Runtime-probed: market_analyst truth 500, noise 0 → value 550, errorBand 412.5.

Lens: Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

Persona: Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.
