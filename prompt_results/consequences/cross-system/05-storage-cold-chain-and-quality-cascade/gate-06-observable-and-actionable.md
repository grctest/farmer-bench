# Gate 6 — Observable and actionable

**Gate result: Passes (source-verified) with caveats.** Each product surface has an
earliest actionable alert naming the lot, a severity and a registered enabling tool; the
`grainStorageRiskReadout` discloses moisture, wet clock, mycotoxin, heating and next-day
spoilage.

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | `get_observation`, `get_inventory`, `get_notices`, `get_safety_status` (read-only observation tools, phase `*`); `get_food_safety_status` |
| Registration / availability | `observeToolEntries` (`get_observation` order 0), `availableToolsForState` phase `*` |
| Handler | `observe.ts#buildObservation` (5,509) composes the alert slices; `observe-alerts.ts#noticeEnablingTool` (5,927) resolves a notice code/`enablingTool` through the live registry; `observe-views-slices.ts` produces the storage slice |
| Engine mutation | observation only; `finalizeAlert` + `resolveEnablingTool` validate the tool reference against `TOOL_REGISTRY` |
| Scheduler / Night caller | alerts are rebuilt on each observation; notices written at Night (`WET_HOLDING_LIMIT`, `SILO_HEATING`, `COOLER_FAILURE`, `WARM_TANK`, `FORAGE_COMBUSTION`, `PROCESSOR_PICKUP_MISSED`) persist in `state.notices` |
| Persisted state | `grainStorageRiskReadout` (lot id, moisture, wet hours/limit, mycotoxin index, `siloHeatingRisk`, next-day spoilage, `sampleGradeSuspected`, `status`); `postharvestAlerts` (aged/spoiled id, shelf life, enabling tool); `forageAlerts`; `flowerCoolerAlerts`; `fishOutletRefusalAlerts`; `forageFeedSafetyAlerts` |
| Observation / alert | `grainStorageRiskReadout`, `postharvestAlerts`, `forageAlerts`, `forageFeedSafetyAlerts`, `flowerCoolerAlerts`, `fishOutletRefusalAlerts`, `WET_HOLDING_LIMIT`, `SILO_HEATING`, `COOLER_FAILURE`, `WARM_TANK`, `PROCESSOR_PICKUP_MISSED` |
| Recovery action | each alert carries a registered `enablingTool` (validated by `resolveEnablingTool`) |
| Buyer / disposal gate | `lotConsumptionBlock`, `effectiveGradeForLot`, `bushelOnlyLotBlock` |
| Ledger / NAV | alert metadata only |
| Evidence class | `source-verified` |

## Earliest actionable observation per product

| Surface | First alert | Severity | Lot/id | Deadline | enablingTool |
|---|---|---|---|---|---|
| Wet grain | `WET_HOLDING_LIMIT` (written when the wet clock crosses its limit) + `grainStorageRiskReadout.status='wet_limit_exceeded'` | notice map + readout | lot id in message | `wetHoldingLimitHours` | `manage_storage` |
| Heating grain | `SILO_HEATING` (night, one-night loss) | high via `noticeSeverity` | lot id | per-night | `manage_storage` |
| Milk | `WARM_TANK` / `COOLER_FAILURE` (`tankDumpNotice`) | mapped | herd id + temperature | night tick | `manage_storage` / `repair_infrastructure_asset` |
| Missed pickup | `PROCESSOR_PICKUP_MISSED` (amount written off, rescheduled day) | mapped | item/source herd | reschedule ordinal | `sell_product` |
| Forage | `FORAGE_COMBUSTION` / aging alert (`forageAlerts`) | high / medium | bale lot id + moisture + days | nightly | `manage_forage` / `sell_forage` |
| Produce | `postharvest:<id>:shelf_life` | medium | graded lot id | shelf-life day | `sell_direct` / `dispose_expired_finished_good` |
| Flowers | `flower_cooler:<id>:COOLING_REQUIRED`, `flower_capacity:<id>:COOLER_FULL`, `flower_unit:<id>:NON_BUSHEL_LOT` | high / medium / medium | cooler or lot id | immediate | `manage_storage action=hold_flowers`, `sell_product` |
| Honey | `apiary_hold:*` / `apiary_taint:*` (salesAlertEnablingTool) | mapped | colony/lot id | hold tick | `get_food_safety_status`/`get_apiary_status` |
| Fish | `fish_outlet_refusal:<id>:<code>` | high | lot id + block code | sale time | `get_food_safety_status` |
| Unsafe forage feed | `forage_feed_block:<id>:<code>` | high | lot id | before ration/sale | `manage_livestock` |

## Caveats

- Notice codes are only actionable after `noticeEnablingTool` resolves them; the map is
  validated against `TOOL_REGISTRY` (`resolveEnablingTool`), and unknown/stale names
  return `undefined` (fail-visible rather than asserting an invalid tool).
- `grainStorageRiskReadout` is a read-only projection; it does not itself change state.
- The `WET_HOLDING_LIMIT` notice is emitted from the phase clock advance, while the
  actual spoilage is priced on the following Night; the interval is bounded to ≤ 24 h
  (`wetBinNightHours`).
- No probe was run to confirm notice emission in a fixed-seed run.
