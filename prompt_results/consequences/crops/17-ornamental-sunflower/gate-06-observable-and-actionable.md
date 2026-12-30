# Gate 6 — Observable and actionable

Gate question: do field status, flower budget, `hold_flowers` rejection codes, cooler/frost alerts
and grade observations disclose cause, severity, ids, deadline and enabling tool in time?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days. Evidence: `source-verified` unless marked. No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | field view (`get_field_status`/observe); `get_flower_enterprise_budget`; `get_storage_status`; `get_soil_report`; `get_field_microclimate`; `get_spray_stop_status`; `get_apiary_quality` |
| Registration / availability predicate | `get_flower_enterprise_budget` phase `*`; field observations bound through `buildObservation`; enabling-tool integrity resolves aliases |
| Handler | `buildObservation` (`observe.ts`), `observe-views.ts`, `observe-alerts.ts`, `flowerCoolerAlerts` (`:3011`) |
| Engine mutation | read-only projections of persisted state (no settlement) |
| Scheduler / Night caller | `advanceFlowerEnterpriseNight` raises expired/expiry/settlement notices; `recordNightNotice` mirrors deadlines to the wall |
| Persisted state | `flowerCutting`, `qualityHistory`, `flowerQuality`, cooler `structure.condition`, `flowerDemand.settlements` |
| Observation / alert | `crop:flowering_heat:<field>`, `crop:hail:<field>`, `crop:frost:<field>`, `crop:water_stress:<field>`, `crop:infection:<field>`, `flower_cooler:<structure>:COOLING_REQUIRED`, `flower_capacity:<structure>:COOLER_FULL`, `flower_unit:<lot>:FLOWER_BUNCH_ONLY`, `FLOWER_EXPIRY_DEADLINE`, `FLOWER_EXPIRED`, `FLOWER_SETTLEMENT` |
| Recovery action | each alert names an `enablingTool` (e.g. `manage_storage action=hold_flowers`, `sell_direct`, `get_field_status`, `get_spray_stop_status`) |
| Buyer / disposal gate | `sell_direct`/`settle_florist_demand` refusal codes carry `enablingTool` |
| Ledger / NAV settlement | observation is read-only; budget rows carry ledger posting ids |
| Exact source symbols | `flowerCoolerAlerts` (`observe-alerts.ts:3011`), `buildingObservation`/`fieldObservation` (`observe-views.ts:5147`), `scheduledDeadline` (`observe-alerts.ts`), `recordNightNotice` (`value-added-processing.ts`), `noticeEnablingTool` (`observe-alerts.ts`), `validateRegisteredToolReference` (`enabling-tool-integrity.ts`) |
| Evidence class | `source-verified`; catalog facts `committed-artifact` |

## Disclosure matrix

| Condition | Earliest observation | Cause / severity / ids / deadline / enabling tool |
|---|---|---|
| Heat at flowering | `crop:flowering_heat:<field>` with `floweringHeatFactor` and severity (high if ≤ 0.8), projected flowering day | cause = hot days above threshold; field id; enabling `get_field_status` |
| Frost / hail | `crop:frost:<field>`, `crop:hail:<field>` at ≥ 0.2 | cause = % damage; field id; enabling `get_field_microclimate`; **provisional flag missing (F-11)** |
| Water stress | `crop:water_stress:<field>` when `etDeficitFactor < 0.85` | Ky stage + factor; field id; enabling `get_soil_report` |
| Disease wetness | `crop:infection:<field>` at infectionPressure ≥ 0.5 | pressure + enabling `get_spray_stop_status`; **head-rot alert excludes flowers (F-04/F-10)** |
| Cooler unserviceable | `flower_cooler:<structure>:COOLING_REQUIRED` | structure id, spoilage factor; enabling `manage_storage action=hold_flowers` |
| Cooler full | `flower_capacity:<structure>:COOLER_FULL` with held/capacity bunches | enabling `sell_product` |
| Undue bunch unit | `flower_unit:<lot>:FLOWER_BUNCH_ONLY` | unit expected/actual; enabling `sell_product` |
| Vase life ≤ 2 days | `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notices (deadline mirrored) | grade, lot id (event key), deadline ordinal; enabling `sell_direct` |
| Settlement | `FLOWER_SETTLEMENT` notice with sold/culled/revenue and crop | enabling `settle_florist_demand` |
| Cut window closing | **No dedicated alert** | **F-10** gap |
| Planting deadline | **No deadline** for `sunflower_flowers` because `FINAL_PLANTING_DAYS` has no row | **F-10** gap |

## Enabling-tool integrity

`noticeEnablingTool`/`resolveEnablingTool` (`enabling-tool-integrity.ts`) validates hints against the
live registry; flower hints (`manage_storage action=hold_flowers`, `sell_direct`, `get_field_status`,
`get_soil_report`, `get_spray_stop_status`, `get_field_microclimate`) resolve to registered tools.
No phantom tool is published.

## Gaps

- **F-10**: no cut-window closing deadline alert; no planting deadline for the flower crop; head-rot
  alert excludes it.
- **F-11**: frost hardiness provisional disclosure absent for annual flowers.
- **F-03**: pollination failure has no grade-level observation (only yield).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Partially functional** — most cause/severity/id/enabling-tool disclosures are live, but
  cut-window/planting deadlines and the Sclerotinia head-rot path are absent.
