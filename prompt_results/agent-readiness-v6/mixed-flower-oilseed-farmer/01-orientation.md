# 01 — Orientation

## Scope

`get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`, and `get_observation`.
Goal: can the agent distinguish a flower block from a `sunflower` oilseed block, see both price sets, and discover the next enabling tool?

## Context

Seed `--seed 1` (not run); ruleset `standard`; opening `F-001` 40 ac with zones `Z-01`/`Z-02`; horizon 365 days. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Check | Tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alerts | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Field list distinguishes crop identity | `get_fields` (observe, order 1, readOnly, phase `*`, `cursor`/`limit`) | `TOOL_REGISTRY`; `availableToolsForState` — no state gate, always admitted | `observeToolEntries` entry `get_fields` | none (read) | none | reads `state.fields`; projects `cropId`, `stage`, `gddAccrued`, no `flowerCutting` | returns public field rows | none | `src/farmbench/tools/registry/observe.ts#get_fields` | source-verified |
| Flower block detail and cut plan | `get_field_status` (observability, order 1.5, phase `*`) | `observabilityToolEntries`; always admitted | `observabilityToolEntries` entry `get_field_status` | none (read) | runs against persisted `flowerCutting.cutsThisYear`/`expectedCutsPerYear`, `floweringHotDays`, `fieldHistory` | reads stand + flower cutting cycle | exposes cut counter and heat-day count | none | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | source-verified |
| Variety choice for flowers | `get_variety_ranking` (observe, order 70, phase `*`; `crop`, optional `fieldId`, `remainingGdd`, `frostRisk`) | `observeToolEntries`; `rankVarietiesCanonical` | `observeToolEntries` | none (read) | n/a | uses engine `VARIETIES` plus catalog `varieties.json` (4 flower rows) | returns ranked flower choices | none | `src/farmbench/engine/varieties.ts#varietiesForCrop`, `#rankVarieties`; `src/farmbench/catalog/data/varieties/varieties.json` | source-verified |
| Both price sets visible | `get_market_offers` (observe, order 71, phase `*`) | `observeToolEntries` | reads `state.market` and catalog crops | none (read) | market prices step at Evening close | `spotPriceCents` resolves flower profile (`cut_flowers` 650, `sunflower_flowers` 900) and sunflower 25c/lb | **direct buyers are filtered out**: `buyers: []` for both flower crops | none | `src/farmbench/tools/registry/observe.ts#get_market_offers` | source-verified — **MXF-04** |
| Direct flower channels discoverable | `get_market_channels` (quotes, phase `*`) | `quotesToolEntries` | reads catalog channels + daily counters | none (read) | n/a | lists `florist_direct` (18%, 2,400 bunch/day) and `flower_cull` (-60%, 900/day), `enablingTool: sell_direct` | returns all channels including direct | none | `src/farmbench/tools/registry/quotes.ts#get_market_channels` | source-verified |
| Mixed-enterprise observation | `get_observation` (observe, order 0, phase `*`) | `observeToolEntries`; always admitted | `buildObservation` | none (read) | Night passes feed notices | includes `flowerEnterpriseView` (`flowerEnterpriseObservation`), alerts, opportunities | flower budget/margin, cull share, enabling tools `manage_storage action=hold_flowers`, `sell_direct`; cooler alerts; **flower_unit alert names `sell_product`** | none | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`; `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` | source-verified — **MXF-06** |

## Findings

- **MXF-04 (Medium):** `get_market_offers` omits direct channels, so a flower block shows no buyers; use `get_market_channels`.
- **MXF-06 (Low):** cooler/unit alerts name `sell_product` (a redirect) instead of `sell_direct`.
- `get_variety_ranking` works for the flower crop ids (MX-04 resolved).
- Next enabling tools are discoverable from `flowerEnterpriseObservation.enablingTools` and `flowerCoolerAlerts`: `build_structure` (`flower_cooler`, 400,000c), `manage_storage action=hold_flowers`, `sell_direct`.

## Status

- **Fully functional** for orientation at source level (distinct crop ids and price profiles; both direct and elevator sets exist). The `get_market_offers` direct-channel omission is an orientation gap (MXF-04), mitigated by `get_market_channels`.
- Evidence class: `source-verified` only. Runtime probe: not performed.
- **Remediation (2026-12-31):** implemented and verified — `get_market_offers` now lists the flower direct channels (`florist_direct`, `flower_cull`) and cooler/unit alerts point at `sell_direct`; the pre-remediation findings above are retained as audit evidence. See `findings-and-fixes.md` Implementation status.

