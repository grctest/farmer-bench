# Stage 1 — Orientation

WORKS: source terms and pending/delivered signals are observable..

## What works

- `get_advice` publishes each source with accuracy/bias/lag/cost from `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:53-134`; `info-network.ts:53-134` used in `tools/registry/info-advice.ts:313`, `info-economy.ts:125`).
- `buildObservation` exposes advice reads, pending requests with `signalRef`, cost/ownerHours and `enablingTool: get_advice` (`observe.ts:2395-2415`), plus the latest delivered signal view.

## What is broken or missing for an AI agent

- Rumours arrive only as `get_observation.rumours` (`tools/registry/observe.ts:305-323`) and carry `stateChange:false` by construction (`info-network.ts:185-199`). There is no rumour-driven decision hook.

## How to fix

- Add an explicit advisory-only label in the observation and, if rumours must influence sales, define a bounded rumour-to-decision bridge with provenance.

## Evidence

- Source-verified: `info-network.ts:53-134,185-199`; `info-advice.ts:201-313`; `observe.ts:2395-2415`; `tools/registry/observe.ts:305-323`.

Lens: Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

Persona: Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.
