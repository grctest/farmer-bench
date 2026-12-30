# Gate 6 — Observable and actionable

**Verdict: Partially functional** (source-verified).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `get_field_status`, `get_flower_enterprise_budget`, `get_inventory`, `get_notices`, `get_storage_status` |
| Registration / availability predicate | Always available; budget tool phase `*`, observation tools phase `*` |
| Handler | `observe-views.ts` field status, `observe-alerts.ts#flowerCoolerAlerts`, `flower-enterprise.ts#flowerEnterpriseObservation`, `advanceFlowerEnterpriseNight` |
| Engine mutation | Observation-only reads; the Night notice writer `recordNightNotice` updates in place by notice id |
| Scheduler / Night caller | `labor-system.ts:566` → `advanceFlowerEnterpriseNight`; `observe-alerts.ts` alert assembly at `:3431` |
| Persisted state | `notices[]`, `extendedSystems.flowerDemand.settlements[]`, `inventory[].storageQuality.flowerQuality` |
| Observation / alert | `FLOWER_EXPIRY_DEADLINE`, `FLOWER_EXPIRED`, `FLOWER_SETTLEMENT`, `COOLING_REQUIRED`, `COOLER_FULL`, `FLOWER_BUNCH_ONLY`, flowering-heat alert (`crop:flowering_heat:<field>`) |
| Recovery action | `hold_flowers`, `sell_direct`, `repair_structure`, `build_structure`, `irrigate_field` |
| Buyer / disposal gate | `settle_florist_demand` result codes include `enablingTool` for refusals |
| Ledger / NAV settlement | None (read-only) |
| Exact source symbol | `FLOWER_EXPIRY_WARNING_DAYS = 2`, `flowerCoolerAlerts`, `flowerEnterpriseBudget`, `flowerCutting` projection (`observe-views.ts:5147`) |
| Evidence class | `source-verified` |

## Earliest actionable observation per cause

| Cause | Observation | Timing | Enabled tool |
|---|---|---|---|
| Frost | `FRST-*` frost alert from the weather/agronomy tick; `FROST_CROP_HARDINESS_C.cut_flowers = 2` (provisional) | At forecast/frost night | `irrigate_field` / frost protection |
| Water stress | `get_field_status` stand water/ET deficit readout; `etDeficitFactor` | Next field tick | `irrigate_field` |
| N stress | `get_nutrient_status` / N balance | Next field tick | `fertilize_field` |
| Failed pollination | hive deficit observation (required 0.5 hives/ac) | Before/during flowering | `manage_bee` placement |
| Approaching cut window | **Missing** — no window/deadline publication, `gddToNextCut` is 650-based while `flowering` starts at 325 GDD (F-07) | — | — |
| Cooler missing | `COOLING_REQUIRED` on `hold_flowers` and on `harvest_field` queue notice; `build_structure` | At harvest | `build_structure` |
| Cooler failed | `COOLING_REQUIRED` alert; enabling tool currently `manage_storage action=hold_flowers` (which itself would fail) rather than `repair_structure` (F-13) | Next read | `repair_structure` |
| Cooler full | `COOLER_FULL` alert, `sell_product` | At `hold_flowers` | `sell_product` |
| Warm hold / vase life | `FLOWER_EXPIRY_DEADLINE` at ≤ 2 days, `FLOWER_EXPIRED` at cull; `flowerDecayProfile` publishes the next grade | Night | `hold_flowers` / `sell_direct` |
| Unsold bunches | `get_flower_enterprise_budget` `bunchesOnHand`, `headroomBunches`, `cullSharePct` | On demand | `settle_florist_demand` |
| Settlement | `FLOWER_SETTLEMENT` notice with sold/culled/revenue | Same Night | `get_flower_enterprise_budget` |

## Gaps

- No cut-window or `gddToFlowering` disclosure (F-07).
- Provisional frost hardiness not disclosed (F-08).
- The `not serviceable` cooler alert points at `manage_storage action=hold_flowers`
  rather than `repair_structure`, creating a dead-end instruction (F-13).
- No demand-ceiling revenue line in `flowerEnterpriseObservation` (F-12).
