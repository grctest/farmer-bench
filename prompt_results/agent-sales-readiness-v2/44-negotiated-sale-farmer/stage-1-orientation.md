# Stage 1 — Orientation

The agent must see the counterparty profile while the reservation price stays hidden, and it must discover that negotiation is possible. Reputation is readable, the reservation is redacted, but the opportunity is mis-gated and the price band is only disclosed on rejection.

## What works

- `get_reputation` publishes the counterparty graph (`src/farmbench/tools/registry/community.ts`), and `publicNegotiationSessions` redacts the hidden reservation (`src/farmbench/tools/registry/advanced-systems.ts:76-96` style projection). [[lat.md/community-welfare#Counterparty reputation]]
- `get_negotiation_status` is registered at `advanced-systems.ts:87` and returns session/offers/status without the hidden walk-away price.
- `open_negotiation`'s description states that the fair-price base comes from the engine mark and that caller `fairPriceCents` is only a bounded fallback (`:257`). [[lat.md/enterprise-economics#Options and negotiation]]

## What is broken or missing for an AI agent

- The `negotiation` opportunity (`src/farmbench/engine/profit-opportunities.ts:278-282`) is gated on `state.fields.length > 0` (`:455-458`) despite `requires:'a lot or standing crop to price'`. It can be advertised with nothing to sell and missed when a lot exists but no field does.
- Band multiples are module-private (`src/farmbench/engine/negotiation.ts:53-55`) and are only revealed in a settlement rejection (`advanced-systems.ts:507-518`); the agent cannot plan an in-band offer before accepting.
- Reputation is readable but not an input to negotiation terms (stage 2), so the counterparty profile the agent sees does not change the offers it receives.

## How to fix

- Gate the opportunity on a positive inventory lot and raise its relevance when one exists.
- Return `minSettlementPriceCents`/`maxSettlementPriceCents` from `open_negotiation` and expose the band multiples in `get_negotiation_status`.

## Evidence

- `src/farmbench/tools/registry/advanced-systems.ts:87,76-96,257,507-518`; `src/farmbench/engine/profit-opportunities.ts:278-282,455-458`; `src/farmbench/engine/negotiation.ts:53-55`; `src/farmbench/tools/registry/community.ts`. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/community-welfare#Counterparty reputation]]
- Probe availability: `--seed 1` blocked by EIO; orientation claims are source-verified.
