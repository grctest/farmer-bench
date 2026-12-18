# Gate 6 — Observable and actionable

**Verdict: Partially functional.** Field status, flower budget, cooler/capacity/unit refusal
codes, frost/heat and grade observations are published, but several enabling hints point at tools
that do not accept flower bunches or are not registered, and the two most time-critical
signals — hive shortfall at bloom and a closing cut window — are not emitted at all (F10, F4, F14).

## Observation inventory

| Signal | First disclosure | Cause / severity / ids / deadline / action | Enabling tool resolves? | Exact symbol | Evidence |
|---|---|---|---|---|---|
| Stand stage / GDD / cut window | `get_field_status`, `get_crop_guide`, observation fields | stage `flowering`, `gddAccrued/720`, `flowerCutting.cutsThisYear`; no explicit window-deadline alert | read tools resolve | `observability.ts#observabilityToolEntries`, `observe.ts#buildObservation`, `phenology.ts#flowerStandHarvestReady` | source-verified |
| Booking refusal | `create_harvest_work_order` result `CROP_NOT_MATURE` with `day` | cause: not flowering / outside window / exhausted; action: wait or replant | `harvest_field` | `registry-work-order-harvest.ts:283-297` | source-verified |
| Cooling required (whole-field) | notice `NOTICE-COOLING_REQUIRED-<order>-<y>-<d>`, `pausedReason` on order | cause: no/failed cooler; ids: order/field; action: build or repair | yes (`build_structure`/`repair_structure`) | `crop-completion.ts:1476-1490`, `infrastructure-assets.ts#flowerCoolingGate` | source-verified |
| Cooler unserviceable | `flowerCoolerAlerts` id `flower_cooler:<id>:COOLING_REQUIRED`, severity high | structure id, spoilageFactor, basis `persisted-state` | **No** — hint `hold_flowers` → `hold_produce`, which refuses ornamentals (F4) | `observe-alerts.ts#flowerCoolerAlerts:2666-2685`, `enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES:5` | source-verified |
| Cooler full | `flower_capacity:<id>:COOLER_FULL`, severity medium | held/capacity bunches in `data` | **No** — hint `sell_product` refuses raw flower lots (F14) | `observe-alerts.ts:2687-2703` | source-verified |
| Unit refusal at bushel outlet | `flower_unit:<lot>:NON_BUSHEL_LOT`, severity medium | actual unit `bunch`, expected `bu`, lot id | **No** — hint `sell_product` (F14) | `observe-alerts.ts:2706-2723` | source-verified |
| Hive shortfall at bloom | **Not emitted.** `fieldDecisionProjection` computes `flowering`, `effectiveHiveCount`, `foragingIds`, only emits bloom-spray risk | no alert for `effectiveHives < acres × requiredHivesPerAcre` | n/a | `observe-alerts.ts#fieldDecisionProjection:3451-3482`, `bees.ts#requiredHivesPerAcre:642-644` | source-verified (F10) |
| Closing cut window | **Not emitted.** no alert reads `flowerCutting.windows` end day | no deadline before window closes | n/a | `flower-contract.ts#flowerCutWindowAllows:113-122` | source-verified (F10) |
| Vase-life expiry | `FLOWER_EXPIRY_DEADLINE` within 2 days; `FLOWER_EXPIRED` at cull; stable notice id per lot | lot id, grade, deadline via `cropYearDeadline`; action in message | `sell_direct` resolves | `flower-enterprise.ts#advanceFlowerEnterpriseNight:986-1019`, `observe-alerts.ts#scheduledDeadline` | source-verified |
| Florist settlement | `FLOWER_SETTLEMENT` per settlement key on its day | crop, sold/culled bunches, revenue; id `${year}:${cropId}:${day}` | `settle_florist_demand` resolves | `flower-enterprise.ts:1020-1033` | source-verified |
| Water / N stress | `get_field_status` and nitrogen-stress readout in observability; advisory frost/heat notices | soil pools, stress index; no dedicated flower peak-window disclosure (F12) | read tools resolve | `observability.ts:914`, `water-rights.ts#irrigationStageWeight:931-941` | source-verified |
| Frost / heat exposure | `frostHarvestGate` warning with override and quality risk at live harvest/plant/work-order callers; hardiness entry 2 °C provisional | crop id, `forecastMinC`, severity via `qualityRisk` 0.15/0.4 | `harvest_field` | `weather.ts#frostHarvestGate:1471-1512`, `water-rights.ts#PLANTING_FROST_HARDINESS_C`, `registry-work-order-harvest.ts:533,874` | source-verified |
| Provisional hardiness disclosure | `frostHardinessIsProvisional` / `FROST_HARDINESS_PROVISIONAL_CROP_IDS` lists `sunflower_flowers` | no live caller for annual flowers; only `perennial-blocks.ts:739` reads the list | n/a | `water-rights.ts:1268-1288`, `weather.ts:77` | source-verified (documented seam) |
| Flower budget / cull share | `get_flower_enterprise_budget` (any crop or full observation) | revenue, labour, cooler, packing, cullLoss, margin, cap/headroom, grade ladder, enablingTools | `manage_storage action=hold_flowers` / `sell_direct` resolve | `diversification.ts:570-593`, `flower-enterprise.ts#flowerEnterpriseObservation:927-968` | source-verified |
| Unsold stems | `QUALITY_REFUSED` result on `settle_florist_demand`; cull/unit readouts | enablingTool `sell_direct` from refusal; `flower_unit:` readout mis-hints (F14) | partially | `flower-enterprise.ts:535-537`, `observe-alerts.ts:2713-2714` | source-verified |

## Gate tuple

- **Public tool/action + schema:** `get_field_status`, `get_crop_guide`, `get_flower_enterprise_budget`, `get_notices`, `get_inventory`.
- **Registration/availability:** read-only, phase `'*'`; `get_flower_enterprise_budget` in diversification domain.
- **Handler:** projections over persisted state; no mutation.
- **Engine mutation:** none.
- **Scheduler/Night caller:** `advanceFlowerEnterpriseNight` writes expiry/settlement notices with stable ids; deadline mirrored into scheduled wall by `recordNightNotice`.
- **Persisted state:** notices, order `pausedReason`, `flowerDemand.settlements`.
- **Observation/alert:** as tabulated.
- **Recovery action:** build/repair cooler, place hive, `manage_storage action=hold_flowers`, `settle_florist_demand`, `disposeFlowerLot`.
- **Buyer/disposal gate:** refusals carry codes and enabling tools.
- **Ledger/NAV settlement:** observations are read-only; `settlementInput` basis where relevant.
- **Exact symbol:** `observe-alerts.ts#flowerCoolerAlerts`/`#fieldDecisionProjection`, `flower-enterprise.ts#advanceFlowerEnterpriseNight`.
- **Evidence:** source-verified.

**Conclusion:** Observation is broad but actionable hints are wrong for three cooler/unit alerts
and the two deadline-critical signals are missing (F4, F10, F14).
