# Gate 6 — Observable and actionable

**Gate verdict: Partially functional.** Flower-grade, vase-life, budget, cooler and settlement observations have live writers with enabling tools, but three first-order deadlines/actions are broken or missing: no cut-window deadline alert (F10), the `hold_flowers` hint routes to a tool that refuses flowers (F11), and unheld decaying flower lots are filtered out of `get_storage_status` (F12). Provisional frost hardiness is never disclosed (F14).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `get_field_status`, `get_storage_status`, `get_flower_enterprise_budget`, `get_notices`, `get_crop_guide`; enabling tools in alert rows. |
| Registration / availability | `observabilityToolEntries` (`get_field_status` 1.5, `get_nav_breakdown` 6.6, `get_crop_guide` 7.5), all phase `'*'`; `diversification.ts#get_flower_enterprise_budget` order 136.5 phase `'*'`. |
| Handler | `observe-views.ts#flower block:3395`, `observe-views-slices.ts#storage slice:169`, `flowerEnterpriseObservation` (`flower-enterprise.ts:927`), `flowerCoolerAlerts` (`observe-alerts.ts:2666`), `advanceFlowerEnterpriseNight` (`:980`). |
| Engine mutation | None — pure read projection; notices are written by the Night notice writer (`recordNightNotice`). |
| Scheduler / Night caller | `advanceFlowerEnterpriseNight` writes `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED`/`FLOWER_SETTLEMENT` rows once per lot/settlement key; `recordNightNotice` mirrors a deadline into a non-payable scheduled row (`lat.md/flowers.md:37`). |
| Persisted state | `NoticeState` (`id`, `code`, `day`, `yearIndex`, `deadline`, `enablingTool`), `storageQuality.flowerQuality`. |
| Observation / alert | See coverage matrix below. |
| Recovery action | `manage_storage action=hold_flowers`, `sell_direct`, `settle_florist_demand`, `build_structure`/`repair_structure`, `irrigate_field`, `fertilise_field`, `manage_bees`. |
| Buyer / disposal gate | `FLOWER_BUNCH_ONLY`, `COOLING_REQUIRED`, `COOLER_FULL`, `QUALITY_REFUSED`. |
| Ledger / NAV | `get_nav_breakdown` and enterprise budget expose margin/cost with posting ids; no posting from reads. |
| Evidence | **source-verified**. |

## Coverage matrix (cause / severity / ids / deadline / enabling tool)

| Cause | Earliest observation | Severity / ids | Deadline | Enabling tool | Status |
|---|---|---|---|---|---|
| Frost exposure | `fieldDecisionProjection` frost injury line (`observe-alerts.ts:1337`); `FROST_CROP_HARDINESS_C.cut_flowers=2` used as if calibrated | 20 %+ injury, field id | next cold night | hazard response | **Gap F14**: `frostHardinessIsProvisional` has no caller; 2 °C threshold never labelled `estimate/low`. |
| Water/N stress | `get_field_status` stand `yieldLimiters`/`qualitySplit`, irrigation-window read (`w3-read-tools.ts#irrigationWindowForField`) | multiplicative quality drag, field id | current window | `irrigate_field`, `fertilise_field` | Whole-field only; zoned neutral (F1), so no zonal warning. |
| Failed pollination | `pollinationPct` in harvest explain (`observe-views.ts#harvestExplainView`) | yield gap, field id | bloom | `manage_bees` | Advisory; grade unaffected (F6). |
| Approaching cut window | `get_field_status` shows `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` (`observe-views.ts:3395-3412`); `observability.ts:712-739` | cuts remaining, field/zone id | **none published** | — | **Gap F10**: no alert with window dates/days remaining/`harvest_field`. |
| Cooler unavailable / full | `flowerCoolerAlerts`: `flower_cooler:<id>:COOLING_REQUIRED`, `flower_capacity:<id>:COOLER_FULL` (`observe-alerts.ts:2666-2701`) | structure id, held bunches | immediate | **resolves to `hold_produce`** | **Gap F11/F16**: message says "hold with hold_produce", but `hold_produce` returns `NON_PRODUCE_CROP` for ornamentals; real route is `manage_storage action=hold_flowers`. |
| Warm / unheld hold | `advanceFlowerEnterpriseNight` expiry notices only when within `FLOWER_EXPIRY_WARNING_DAYS=2` of vase-life end | lot id, grade, days to expiry | `cropYearDeadline` → deadline wall | `sell_direct` | Present but late; unheld lots hidden from `get_storage_status` (**F12**). |
| Vase-life drop | `get_storage_status` flower row (`flowerGrade`, `vaseLifeDaysRemaining`, `damagePct`, `enablingTool`) (`observe-views-slices.ts:262-276`) | per lot | immediate | `'process_value_added_batch'` or alias-mapped `'hold_produce'` | Hidden for unheld lots (F12); hint not the holding action. |
| Unsold / demand headroom | `get_flower_enterprise_budget`: `demandCapBunches`, `settledBunches`, `headroomBunches`, `cullSharePct`, `costStack` provenance | per crop/year | current year | `settle_florist_demand` | Live and correct for that tool; bypassed by `sell_direct` (F17). |
| Cull / refusal | `FLOWER_BUNCH_ONLY`, `UNACCEPTED_GRADE`, `QUALITY_REFUSED` with `enablingTool:'sell_direct'` | lot id, grade | immediate | `sell_direct`/disposal | Live. |

## Enabling-tool resolution check

- `ENABLING_TOOL_NAME_ALIASES.hold_flowers = 'hold_produce'` (`enabling-tool-aliases.ts:5`); `noticeEnablingTool` and `salesAlertEnablingTool` apply it (`observe-alerts.ts:4547-4580,4609-4610`). The registered `hold_produce` tool (`storage.ts:3126`) requires a produce profile and refuses `handlingClass:'ornamental'` with `NON_PRODUCE_CROP` (`:3143-3149`). The correct action is `manage_storage action=hold_flowers` (`storage.ts:2391`). **An agent following the published hint cannot recover the cooler failure (F11).**
- `settle_florist_demand`'s `CAPACITY_EXCEEDED` reply carries `enablingTool:'hold_flowers'` (`diversification.ts:632-634`), which observation-layer normalization would likewise rewrite to the unusable `hold_produce`.

## Per-entity verdict (gate 6)

| Entity | Observation verdict |
|---|---|
| Crop | Stress/frost visible on whole-field; zoned stress invisible (F1); provisional hardiness undisclosed (F14). |
| Stand | Cut counter visible but no window deadline (F10). |
| Bunch lot | Grade/vase visible when held; unheld decaying lots excluded (F12); holding hint broken (F11). |
| Florist outlet | Budget/headroom/settlement notices live; capacity hint broken; second outlet bypasses observation truth (F17). |
