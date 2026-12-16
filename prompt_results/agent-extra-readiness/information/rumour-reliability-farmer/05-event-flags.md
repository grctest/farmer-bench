# Stage 5 — Event flags

Question: does attending an event grant a knowledge flag that reaches the decision path?

## What works

- `src/farmbench/tools/registry/info-events.ts` calls the pure `attendEvent` gate (`src/farmbench/engine/info-network.ts#attendEvent`), which enforces the offer's phase, available owner hours and cash before anything is charged (source-verified).
- On success it posts the fee through `payCash`, adds owner hours, and persists the flag with `withInfo(... knowledgeFlags: flags)`; a repeat returns `ALREADY_ATTENDED` with no charge.
- The five offers and their flags are closed data (`FARM_EVENT_OFFERS`), and each flag has a published reduction (`KNOWLEDGE_FLAG_REDUCTION`).
- The flag is durable: `knowledgeFlagReadout` reports `expiresAt: null` and `appliesTo: 'advice-fidelity'`.

## What is broken or missing

- The `attend_event` description says the flag "reduces the relevant risk rate", which overstates the actual effect (Stage 6). The reduction table is 0.05–0.25 and no risk rate reads it.

## Evidence

- Source-verified: `info-events.ts` lines 70–120; `info-network.ts` lines 537–727.
