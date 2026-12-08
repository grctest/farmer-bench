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

## Enhancement pass

Re-verified each finding against current source. Runtime not re-probed; setup unchanged.

- Re-verified: M-64-2 - no `SPECIALTY_PROGRAMME_TERMS` document list contains a refuge id and `programmeRequiresRefuge` (`input-market.ts:1159-1161`) therefore never fires; M-64-3 - the planting gate is entered only on `refugePolicy=strict` or a signed requirement (`registry-work-order-planting.ts:1519-1523`) and the strict path returns `OK` with no requirement (`input-market.ts:1261-1264`); L-64-1 - `shocksEnabled = true` and `_runConfig` unused (`systems.ts:75-95`); L-64-2 - the cap is applied per order (`input-market.ts:672-693`) and `extendedSystems.inputMarket.stock` has no writer in `src`.
- Fix assessment: M-64-2's fix is valid but incomplete - `persistedRefugeAcres` (`input-market.ts:1205-1243`) takes the maximum over all lots/fields/deliveries for a product, so one compliant lot would satisfy later orders; scope it per order/lot.
- Could not be verified: persona profitability, a 365-day run, and dispatcher behaviour (runtime not re-probed).
- Note: the prompt's post-remediation notes claim M-64-1 is resolved via a `realism_v1`/multiplier predicate; current `systems.ts:95` contradicts that, matching L-64-1.
- Cross-report: stage 6's recoverability claim is incomplete - `relicense_seed` does not clear `specialtyIdentity.stewardshipAuditPassed` stamped by a refused settlement (`markets-specialty.ts:832-848`, `input-market.ts:528-530`). Same defect as NEW-01 in `seed-production-farmer`; one shared fix in `relicense_seed` covers both personas.
- Queries/reads: `grep refuge` in `specialty-contracts.ts`, `grep refugeOrderGate|seedOrderRefugeCheck|programmeRequiresRefuge|refugeRequirementForSeedProduct`, `grep inputMarket stock`, `grep persistedStock`; read `engine/systems.ts` (60-139), `engine/input-market.ts` (255-294, 640-719, 1140-1349), `tools/registry-work-order-planting.ts` (1495-1584).
- Evidence classes: all enhancement claims source-verified; none committed-artifact, runtime-probed or historical.
