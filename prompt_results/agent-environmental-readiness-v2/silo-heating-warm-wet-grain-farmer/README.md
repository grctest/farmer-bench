# silo-heating-warm-wet-grain-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Nightly bushel loss and the oilseed threshold in the loss predicate plus alert publication are live in current source; those prior items stay resolved. Three gaps remain (2 High, 1 Low): the observation readout still applies the grain gate to oilseed, the Night predicate hardcodes 25 C, and no paired aerated counterfactual lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: warm wet grain self-heats in bins, with a lower threshold for oilseed and a nightly bushel loss rather than a notice

## Design docs read first

`lat.md/crops.md#Yield and harvest` — stored grain moisture and shrink. `lat.md/machinery-labor.md#Machinery, labor, and stores` — storage assets and night effects. `lat.md/weather.md#Daily weather` — ambient warmth that drives heating. `lat.md/environmental-systems.md#Environmental readiness integration` — event proposals. root `README.md`.

## Key source symbols (source-verified)

- storage-logistics.ts#siloHeatingRiskLots (:645), #SILO_HEATING_OILSEED_THRESHOLDS (:608), #siloHeatingLossBu
- drying.ts#siloHeatingRisk alias (:905); market-system.ts:456 (loss applied), drying.ts#MAX_DRYING_AIR_TEMP_C (:1036)
- finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT (:66); lender.ts#hasWarehouseReceipt (:151)
- observe-alerts.ts (silo_heating alert, event gate comment storage-logistics.ts:699)

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Threshold](stage-2-threshold.md) · 3. [Night Loss](stage-3-night-loss.md) · 4. [Mitigation](stage-4-mitigation.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 3 (2 High, 1 Low); 1 resolved since the prior audit

1. **High** — Observation readout uses grain gate for oilseed.
2. **High** — Night predicate hardcodes 25 C.
3. **Low** — No paired aerated counterfactual lens.
- **Resolved:** Notice-only loss, oilseed threshold in loss predicate, alert publication.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
