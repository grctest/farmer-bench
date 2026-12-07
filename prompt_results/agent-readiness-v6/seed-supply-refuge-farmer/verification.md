# Verification

## What was verified

- Registry/dispatch surface: `order_input`, `cancel_input_order`, `relicense_seed`
  are real entries in `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`.
- Order path: `placeInputOrder` validates quantity, supplier category, refuge,
  cash; schedules a delivery; posts prepaid/cash (`input-market.ts:595-1023`).
- Delivery path: `deliverDueInputOrders` is called from the markets system
  (`market-system.ts:861`) and settles prepaid → inventory once
  (`input-market.ts:1048-1133`).
- Seed consumption: `requireSeedInventoryForPlantOrder` /
  `consumeSeedInventoryForPlantOrder` are called from the planting tool
  (`registry-work-order-planting.ts:1516,1574`) and the scheduler
  (`scheduler/index.ts:1334`); the consumption is recorded once per work order.
- Observation: `inputMarketObservation` is exposed by `get_input_market`
  (`market-input-read.ts:22`) and names `order_input` as the enabling tool.
- Shocks: `createSupplyShockSystem` is assembled by `catalogSystemOptions`
  (`systems.ts:108`) and consulted by `placeInputOrder`
  (`input-market.ts:727-795`) and `revalidateSupplyShockExposure`
  (`supply-shocks.ts:391`).
- Refuge: `SPECIALTY_PROGRAMME_TERMS` document lists were read; none contains
  `refuge` → the gate is inert (M-64-2).

## What was NOT verified

- No dispatcher run: no `bun test`, no check chain, no model provider, no `lat`
  CLI. Runtime behaviour is **not re-probed**.
- No 365-day fixed-seed simulation, so persona profitability is not established.
- Full harvest → crop-sale → NAV path was not traced end to end; only the
  input-side accounting was.
- `TOOL_ARG_ALIASES`/`fallbackArgKeysFor` parity was sampled (the generated
  fallback data is minified JSON), not exhaustively diffed.

## Search queries used

- `rg`-equivalent via the Grep tool over `src/farmbench/engine` and
  `src/farmbench/tools` for: `refugeOrderGate|refugeRequirementForSeedProduct`,
  `deliverDueInputOrders|consumeSeedInventoryForPlantOrder|requireSeedInventoryForPlantOrder`,
  `inputMarketObservation|seedShortageAlerts`, `catalogSystemOptions|shockFrequencyMultiplier`,
  `SPECIALTY_PROGRAMME_TERMS`, `documents:`.
- Direct reads: `input-market.ts` (full), `supply-shocks.ts` (full),
  `systems.ts:70-199`, `specialty-contracts.ts:380-813`,
  `registry/inputs.ts` (full), `registry-work-order-planting.ts:1495-1564`,
  `foundation.ts:1000-1089`.

## Evidence summary

| Claim | Class |
| --- | --- |
| Refuge gate inert (M-64-2) | source-verified |
| Planting refuge gate wired but inert (M-64-3) | source-verified |
| Shocks always enabled (L-64-1) | source-verified |
| Caps are supplier-side only (L-64-2) | source-verified |
| Seed consumed once per work order | source-verified |
| Persona profitability | not established |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.
