# Stage 5 — Nightly progression

Question: do unmitigated incidents worsen and damage assets?

## Design intent

`lat.md/compliance-trade.md` defines nightly incident progression with a per-day loss.

## What works (source-verified)

- `advanceIncidentsNight` (`:412-467`) posts a real `losses`/`cash` entry with containment-based reduction, and records `lossPosted`/`lastLossDay`.
- `events.ts:636-656` applies flood asset exposure each night while the flood is active and the incident is open.

## What is broken / missing for an AI agent

- **F-03:** progression is one-shot: after the first overdue night `status` becomes `escalated` (`:450-455`) and the `:425` early return prevents further losses, contradicting the published `lossPerDayCents`.
- **F-04:** a protected asset loses protection on the first exposure night, so night 2 damages it despite mitigation.

## How to fix

Post bounded per-night losses while the incident remains open, and key protection to the flood event window.
