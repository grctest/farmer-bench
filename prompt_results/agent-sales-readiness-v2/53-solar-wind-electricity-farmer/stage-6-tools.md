# Stage 6 — Tools

The diversified tool group is registered, phase-gated and schema-exposed. Crucially for the brief, no energy tool accepts a price, premium, haircut or grade — all value comes from engine constants and state-derived weather — so caller-price rejection is satisfied by construction.

## What works

- `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:38`) is spread into the canonical registry at `src/farmbench/tools/registry.ts:172`; conversion is order 131 and settlement 132 (`:78-166`). [[lat.md/tool-domains#Registry groups]]
- Generated schemas expose `technology`, `fieldId`, `field_id` and (via `COMMON_TOOL_ARG_KEYS`) `acres` for conversion, and only `action` for settlement (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.convert_field_to_energy` / `tools.settle_energy_contracts`; `input-schema-fallbacks.ts:346-477`).
- **Caller-price authority holds:** no energy handler reads a price-like arg; settlement uses `ENERGY_REVENUE_CENTS_PER_KWH`, `ENERGY_CONTRACTED_FLOOR_SHARE`, the weather-derived kWh and the condition factor (`src/farmbench/engine/diversified-enterprises.ts:95-97,687-824`). The v1 caller `seed` argument has been removed (`diversification.ts:125-126`).
- Dispatch errors are engine codes (`NO_ENERGY_SITES`, `ALREADY_SETTLED`, `INSUFFICIENT_FUNDS`) with enabling tools, not missing-tool errors. [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- F-01: the only caller-controlled input that ever fed settlement (`seed`) is gone, but the replacement state field is never populated — the tool surface cannot express the authoritative run seed at all.
- Conversion lacks a `dry_run`/quote read tool despite `energyConversionQuote` existing (F-03 stage 3).
- Settlement lacks `dry_run` and a `daysMetred` preview, so a once-per-year action cannot be rehearsed (F-04).

## How to fix

1. Thread the run seed into `runConfig.weatherSeed` and keep the tool seed-free.
2. Add read-only quote/settlement-preview tools that use the same engine helpers, with `dry_run` gating.
3. Keep price arguments out of the schemas and add a spoofed-price regression test asserting no cash effect.

## Evidence

`src/farmbench/tools/registry/diversification.ts:38,78-166`; `src/farmbench/tools/registry.ts:172`; `src/farmbench/tools/input-schema-fallbacks.json`; `src/farmbench/tools/input-schema-fallbacks.ts:346-477`; `src/farmbench/engine/diversified-enterprises.ts:687-824`. [[lat.md/tool-domains#Schema fallbacks]] Probe unavailable (EIO), see F-09.
