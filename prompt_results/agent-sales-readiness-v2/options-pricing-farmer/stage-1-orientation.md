# Stage 1 — Orientation

WORKS: contract strikes/expiries are catalog-backed and tools are registered..

## What works

- `catalog/options.ts#loadOptionsCatalog` validates contracts with `min_strike_cents <= max_strike_cents` (`lat.md/catalog-domains.md:31`); `open_option`/`settle_option` are registered (`tools/registry/advanced-systems.ts:673-760,860-930`).
- Quote tools are registered in `tools/registry/quotes.ts` (`lat.md/environmental-sales-remediation.md:11`).

## What is broken or missing for an AI agent

- No observation field lists open option positions, strikes or marks; `get_observation` must be supplemented by a tool call the agent must know.
- `open_option` uses caller `expiresYearIndex`/`expiresDay`; an agent can name an expiry but cannot see a premium curve before paying.

## How to fix

- Project `state.options.positions` (id, kind, side, strike, days left, premium, mark, margin) into Observation.

## Evidence

- Source-verified: `catalog/options.ts`, `tools/registry/advanced-systems.ts:673-760,860-930`; `lat.md/environmental-sales-remediation.md:11`.

Lens: Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

Persona: Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.
