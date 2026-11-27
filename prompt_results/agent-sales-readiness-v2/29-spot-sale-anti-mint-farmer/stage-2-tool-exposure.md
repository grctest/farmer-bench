# Stage 2 — Tool exposure

`sell_spot` is registered, phase-gated and dispatchable through the public tool surface, and the committed baseline records it returning `OK` on seed 1. The schema itself is not agent-safe: it advertises `priceCents`, which the handler then rejects.

## What works

- `sellSpotToolEntries` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:103-673`) registers `sell_spot` (order 22, domain `markets`, action `sell_spot`, phase `E`) and is spread into `marketsToolEntries` (`tools/registry/markets.ts:60,184`). [[lat.md/tool-domains#Tool domains#Registry groups]]
- `docs/reference/scripted-year-baseline.json:60-74` records a `pulse_grain_sale` scenario with `sell_spot` code `OK`, `ledgerBalanced:true` and `targetValueFlowCents:50000`. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- The handler rejects caller prices before any state change (`markets-tool-sell-spot.ts:132-144`) and checks liens first (`:117-130`).
- Dry-run and dispatch validation apply to the markets domain (`tool-domains.md` § Dry run; `runner/tool-validation.ts#validateToolArgs`). [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- `"sell_spot"`'s generated fallback schema includes `priceCents` (`tools/input-schema-fallbacks.json`), so a schema-conformant agent can legitimately send a price and be rejected. (F-02)
- The rejection data has `rejectionCode`, `ignoredArgs`, `field` and `reason` but no `enablingTool` (`:134-143`), unlike other domain rejections such as `ELEVATOR_REJECTED`. (F-02)
- `sell_spot` is phase `E` only (`:110`); an agent attempting it in morning/afternoon gets a phase rejection with no quote hint. [[lat.md/simulation#Simulation core#Phase clock]]

## How to fix

1. Remove `priceCents` from `sell_spot`'s fallback entry (or apply a per-tool price-key denylist in `fallbackArgKeysFor`).
2. Add `enablingTool:'get_spot_quote'` and `acceptedArgs` to the `INVALID_SALE` data at `:132-144`.
3. Advertise the evening-phase prerequisite with an enabling tool in the observation opportunity.

## Evidence

`markets-tool-sell-spot.ts:103-144`; `tools/registry/markets.ts:60,184`; `tools/input-schema-fallbacks.json`; `docs/reference/scripted-year-baseline.json:47-74`. Probe unavailable (EIO); registration is source-verified plus committed artifact.
