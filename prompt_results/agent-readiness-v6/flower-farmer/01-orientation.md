# Stage 1 — Orientation

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, `get_observation` (phase `*` reads, `lat.md/tool-catalog.md:15`) | Registry uniqueness throw (`registry.ts:641-650`); `availableToolsForState` phase/prereq (`745-764`) | Field status publishes `flowerCutting {cutsThisYear, expectedCutsPerYear}` + `floweringHotDays` (`observability.ts:660-668`) | Flower lots block with grade/vase-life + `hold_flowers` enabling (`observability.ts:299-353`) | — | source-verified | Pass |
| Reachable (discovery) | Crop ids `cut_flowers`, `sunflower_flowers` in `CROP_IDS`/`FLOWER_CROP_IDS` (`catalog/schemas.ts:59-68`); bunch unit `FLOWER_SALE_UNIT` (`flower-contract.ts:25`) | Catalog crops carry cutting windows/prices (stage 02) | `get_flower_enterprise_budget` + observation view (`diversification.ts:564-593`; `observe-views.ts:3638`) | Cooler: `flowerCoolerAlerts` iterates **existing** cooler structures only (`observe-alerts.ts:2279`) — with no cooler built (opening farm has none; template only, `scenario.ts:173`) **no alert fires** | Cooler build spec published only via `build_structure` enum | source-verified | **Fail**: cooler prerequisite undiscoverable before first harvest queue (F92-02) |
| Effective | Buyer channels discoverable via `get_market_channels` (registry `market-channels.ts`); florist channels in catalog (stage 07) | — | Standing/capacity read models in direct-channels | — | — | source-verified | Partial |
| Observable | Enabling hints: cooler alerts say "hold flowers with hold_produce" but tool id `hold_flowers` (`observe-alerts.ts:2286-2287`); gate payloads say `hold_flowers` when the fix is building a cooler (F92-01) | — | `resolveEnablingTool` alias map exists (`tools.md:41`) | Hint/message mismatch | — | source-verified | Partial |

## Trace

Orientation reads are phase-`*` and state-derived; flower identity/units/windows are catalog-published and echoed in field/inventory views. The missing discovery is *capital*: nothing in the read surface says "you must build a 400,000¢ flower_cooler before any cut can complete" until a harvest completion queues (stage 04). Seed spend therefore precedes the first actionable cooler signal for a from-scratch farm.

Findings: F92-01, F92-02.
