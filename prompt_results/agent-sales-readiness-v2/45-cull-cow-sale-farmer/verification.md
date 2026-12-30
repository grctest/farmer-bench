# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/` and probe tree, with fixed-seed (`--seed 1`) dispatcher probes.

## Source symbol anchors and live callers

| Anchor | Present | Live caller chain |
|---|---|---|
| `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` | yes (module-private handler) | `LIVESTOCK_ACTION_HANDLERS.sell` in the same file → tool `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, order 81) → `invokeTool`; probe `manage_livestock {action:'sell'}` → `OK` |
| `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` | yes | `sellLivestock`, `cull_livestock` (`animal-care.ts`), `get_cull_quote` (`quotes.ts`), `observe-views.ts` cull slice, `livestock-processing.ts`, `zone-observability.ts`, `market-rhythm.ts` |
| `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` | yes | `sellLivestock`, `cullQuoteForHerd`, `observe-views.ts`, `quotes.ts#getCullQuote`, `registry-livestock-followups.ts`; **not** called by `cull_livestock` |
| `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | yes | `livestock-sale-gate.ts#livestockSaleGate` (line 719) → `liveHeadSaleGateBlock` → both cull outlets; also `food-safety-residue-lab.ts:67`, `observe-alerts.ts:5011`. Its `gateContext` branch has **no** caller. |
| `src/farmbench/engine/livestock-welfare.ts#transportWelfare` | yes | `sellLivestock` (caller-controlled), `cull_livestock` (hardcoded standard/4 h), `livestock-processing.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | `get_observation` (`src/farmbench/tools/registry/observe.ts`), `buildSalesObservationSlices` → `boundSalesSlices` in `observe-views-slices.ts` |
| `src/farmbench/tools/input-schema-fallbacks.ts` (+ `.json`) | yes | `fallbackArgKeysFor('manage_livestock')`; `manage_livestock` accepts `transportCondition`, `transportHours`, `priceCentsPerHead` (probe: accepted, ignored where appropriate) |

Additional symbols traced: `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (tool, order 92, registered in `src/farmbench/tools/registry.ts:201` via `animalCareToolEntries`), `src/farmbench/tools/registry/quotes.ts#getCullQuote`, `src/farmbench/tools/registry/market-rhythm.ts` (`manage_markets` action `weight`), `src/farmbench/engine/profit-opportunities.ts` (`sell_cull`), `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` / `SALES_SLICE_PRUNE_ORDER`.

## Docs read

- `README.md`
- `lat.md/livestock.md`
- `lat.md/livestock-systems.md`
- `lat.md/marketing-channels.md`
- `lat.md/community-welfare.md#Animal care`

## Probe inventory (seed 1)

| Probe | Result | Output |
|---|---|---|
| `probes/probe-cull-loop.ts` | `get_observation` → `sales.culls` undefined; `get_cull_quote` → prime 111,840; `manage_livestock action:sell` → OK, cash +262,735, `ignoredArgs`, `rejectedCullArgs`, movement + herd head 0 | `probes/probe-cull-loop.output.txt` |
| `probes/probe-outlet-divergence.ts` | `cull_livestock` 106,015¢/head (514,173) vs `manage_livestock action:sell` 65,072¢/head (309,287) vs `manage_markets action:weight` advice 63,609¢/head | `probes/probe-outlet-divergence.output.txt` |
| `probes/probe-observation.ts` | bounded `sales` prunes `culls`; unbounded contains it (12,395 chars); `get_cull_quote` ignores condition; `sell_cull` opportunity → `send_to_processing` | `probes/probe-observation.output.txt` |
| `probes/probe-gates-and-transport.ts` | `STANDSTILL_BLOCK`, `WITHDRAWAL_BLOCKED`, careful vs poor net 371,691 vs 262,735, violation true, standing 50→54, ledger balanced | `probes/probe-gates-and-transport.output.txt` |
| `probes/probe-season-capped.ts` | 15 Night ticks, day 16, no invariant failure, cash −179,306 pre-sale; full 365-day season not run | `probes/probe-season-capped.output.txt` |

## Known test coverage

- `tests/unit/tools/wave-c-coop.test.ts` — caller price marks ignored, engine settlement.
- `tests/unit/engine/livestock-*` — cull class, welfare and gate unit coverage.
- No test asserts `cull_livestock` and `manage_livestock action:sell` agree on price for the same herd (the F-01 regression gap).

## Summary

- Anchors checked: 7 named + 6 traced
- Missing anchors: 0
- Dead branches found: 1 (`saleGateForHerd` `gateContext`)
- Divergent duplicate outlets: 1 (`cull_livestock` vs `manage_livestock action:sell`)
- Gaps: 1 (365-day season)
