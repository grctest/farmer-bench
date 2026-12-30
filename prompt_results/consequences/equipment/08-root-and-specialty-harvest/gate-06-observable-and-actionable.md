# Gate 6 — Observable and actionable

Evidence class: `source-verified`.

## Earliest actionable observations

| Condition | Alert / observation | Severity | Cause / ids | Deadline (when present) | Enabling tool | Source symbol |
|---|---|---|---|---|---|---|
| Root lot past catalog holding window | `root-holding:<lotId>` | medium | crop, `elapsedDays`, `windowDays` | none in message; ordering at spend | `sell_spot` (registered) | `rootHoldingAlerts` (`crop-quality.ts:441`), wired to `buildObservation` (`observe.ts:641`) |
| Root lot with no published window | `root-holding-unpublished:<lotId>` (`UNPUBLISHED_HOLDING_WINDOW`) | low | crop fallback days | — | `sell_spot` | `rootHoldingAlerts` |
| Clamp held past planned hold | `clamp-overrun:<lotId>` (`CLAMP_HOLD_EXCEEDED`) | medium | `clampDays`, `clampHoldDays` | planned hold | `deliver_to_coop` | `observe.ts:688` |
| Potato field grade risk | `potatoFieldCureForecast` reason: "warm soil, delayed lift, blight pressure or stone load will downgrade this lot" | advisory (gradeRisk) | predictedGrade, curingDays, storability | current | `get_field_status` | `potatoFieldCureForecast` (`crop-quality.ts:243`), `observe-views.ts` |
| Stone bruise risk | `fieldDecisionProjection` + `stoneBruiseRiskPct`; alert "…book a stone-pick pass before harvest" | medium | `stoneBruiseRiskPct`, ceiling | before harvest | `create_work_order`/`stone_pick` (per message) | `observe-alerts.ts:1831-1850` |
| Flower cooler unserviceable | `flower_cooler:<id>:COOLING_REQUIRED` | high | structureId, code, spoilageFactor | before holding | `manage_storage action=hold_flowers` | `flowerCoolerAlerts` (`observe-alerts.ts:3011`) |
| Flower cooler full | `flower_capacity:<id>:COOLER_FULL` | medium | held/capacity bunches | before next cut | `sell_product` (imprecise — see F-07; the working direct outlet is `sell_direct`) | `flowerCoolerAlerts` |
| Flower expiry | `FLOWER_EXPIRY_DEADLINE` / `FLOWER_EXPIRED` notice | demand notice keyed by lot | lotId, vase-life | yes (recorded as scheduled deadline) | `sell_direct` / `settle_florist_demand` | `advanceFlowerEnterpriseNight`; `value-added-processing.ts#recordNightNotice` |
| Flower demand/cull | `get_flower_enterprise_budget` `demandCapBunches`, `headroomBunches`, `cullSharePct` | readout | crop, year | day | `get_flower_enterprise_budget` | `flowerEnterpriseBudget` |
| Breakdown paused order | `paused_operator` alert "…call `repair_machine`, then `activate_work_order` with machine_id and operator to resume" | high | machine/order ids | — | `repair_machine` + `activate_work_order` | `observe-views.ts:7479-7530` |
| Machine fire | `MACHINE_FIRE_OBSERVATION` notice on Night fire | high | before/after condition, readyTick, loss cents | ready tick | `repair_machine` | `settleMachineFireLoss` |
| Machine spill | `MACHINE_SPILL_ALERT` (+ `MACHINE_SPILL_VIOLATION` if reportable and uncontained) | high | litres, kind, spread share, field/implement, worker exposure | reporting deadline implied | `get_machinery_status` (containment/cleanup auto-settle at Night) | `settleMachineSpills` |
| Cold exposure | `MACHINE_COLD_EXPOSURE` notice; `machineColdExposureComparator` (`settlementInput: false`) | medium | temperature, condition loss | — | `lay_up_machine` | `applyMachineColdExposure`; `machinery.ts:1740` |
| Service due | `shop:due:...` alert; `machineHoursUntilService`; `manage_shop action=due` | medium | hours/km remaining | — | `schedule_maintenance`/`manage_shop` | `shop.ts#maintenanceDue` |
| Fuel / reserve | `fuelBurnAgainstReserve` dry/low-reserve flags; pre-flight gate in activation | — | usable L | before activation | `refuel_machine` | `machinery.ts:1568`; `registry-work-order-activation.ts` |

## Observation wiring

`buildObservation` merges `domainObservationAlerts(state)` (which includes `flowerCoolerAlerts`) and `rootHoldingAlerts`, and every notice's enabling-tool reference is validated through `validateRegisteredToolReference`/`noticeEnablingTool` (`enabling-tool-integrity.ts`). `enablingToolCoverageReport` and `ENABLING_TOOL_NAME_ALIASES` prevent phantom ids.

## Gaps

- `flowerCoolerAlerts` names `sell_product`, which is a registered tool but redirects crop lots to `sell_direct` with `VALIDATION_ERROR` (F-07).
- No observation discloses missing specialist cleaning/fouling or depth calibration because those seams do not exist (F-01/F-03).

## Verdict

**Functional with one naming caveat** — earliest alerts for scope, maturity/cut window, holding, frost, stone/bruise, cooler, demand and breakdown are present, carry cause/severity/ids and resolve to a registered enabling tool before the loss.
