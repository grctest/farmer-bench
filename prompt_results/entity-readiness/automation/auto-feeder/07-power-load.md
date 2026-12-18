# Stage 7: Power and load

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

The 3 kW load, grid/generator availability gate, outage advance and load alerts are real. Two gaps: `report_grid_outage` is unusable through its provider schema (it omits `days`), and grid electricity is never priced, so the load has availability consequences but no operating cost.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `get_power_status` is exposed with `generatedKwh`; `report_grid_outage` is exposed but its provider schema omits `days`, `cause` and `extend`, so it cannot perform its one required action. |
| Reachable | PARTIAL | Power state is optional: with no seam `powerAvailable` is true (legacy). With a seam, the feeder runs while grid up or while a usable generator covers the installed load. Reporting a new outage from the tool surface is not reachable. |
| Executed | PASS | `powerAvailable` is checked before every non-irrigation rule execution and again for bound assets (automation.ts lines 768, 820); `advancePowerNight` runs at the end of every Night (line 859). |
| Effective | PASS | During an outage without sufficient backup the feeder is skipped with `power_unavailable`; `pausedAutomationAssetsForState` names each paused serviced asset. Generator fuel is burned and posted on carried nights. |
| Observable and recoverable | PARTIAL | `get_power_status` shows grid state, generator kW/fuel, switch condition, low-reserve alert and last Night executions; `get_automation_status` shows `totalLoadKw`, `backupCapacityKw` and `loadWithinBackup`; the observation power view adds `installedAutomationLoadKw`, `generatorReserveHours` and `pausedAutomation`. The recovery tool `report_grid_outage` is broken, and refuel is the only reachable repair. |
| Settled and durable | PASS | `advancePowerNight` posts one fuel ledger pair, decrements the outage, clears the cause at zero and recomputes the optional availability bucket. |
| Repeatable and economical | PARTIAL | Outages repeat and are bounded (max 30 days). No grid-energy cost exists (AF-M5). |

## Trace

- `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` (160–167): sum of `AUTOMATION_POWER_KW` over assets with `conditionPct > 0`; one `auto_feeder` is 3 kW.
- `src/farmbench/engine/automation-assets.ts#automationLoadKw` (276–278) delegates to it; `#automationLoadWithinBackup` (284–286) is simply `powerAvailable(state)`.
- `src/farmbench/engine/power-system.ts#powerAvailable` (233–242): true with no seam, true while `gridUp`, otherwise requires `generatorUsable` and `generatorKw × infrastructureFactor ≥ installedAutomationLoadKw`.
- `#generatorUsable` (137–157): needs an existing power seam, `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, a non-failed infrastructure generator, and (when a generator automation asset exists) one with `conditionPct > 0`.
- `#advancePowerNight` (361–434): decrements `outageDaysRemaining`, sets `gridUp` when it reaches 0, burns `generatorNightFuelLitres(generatorKw, fuelL)` on carried nights, posts `utilities`/`cash`, emits `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator`, and reapplies the availability bucket.
- `#generatorBurnForNight` (332–338) and `#generatorNightFuelLitres` (347–354): burn is capacity-based (`20 kW → 1 L/night`), not load-based.
- `src/farmbench/tools/registry/operations.ts#report_grid_outage` (933–970): reads `input['days']` (941), optional `cause` and `extend`; maps `ALREADY_OUT` to `PRECONDITION_FAILED`.
- `src/farmbench/tools/registry/operations.ts#get_power_status` (976–1042): explicit schema with `generatedKwh`; returns `power`, `available`, generator data, `installedSwitchConditionPct`, `lowReserveAlert`, `exportQuote`, outage hazard, `lastNightExecutions` and `standaloneSurplus`.
- `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert` (805–828): positive-but-insufficient fuel alert with `refuel_generator`.

## Entity-specific checks from the prompt

- `automationLoadKw`, `automationLoadWithinBackup`, `generatorUsable` and `powerAvailable` gate 3 kW against grid or generator: yes. Note `automationLoadWithinBackup` has no independent load check; it is an alias for `powerAvailable`.
- A grid outage with insufficient backup returns `power_unavailable`: yes, as the execution reason and a `POWER_UNAVAILABLE` notice.
- The agent can see the load and the next enabling tool (`buy_automation`, `service_automation`, `report_grid_outage`): load is visible in split tools; `buy_automation`/`service_automation` hints exist; **`report_grid_outage` cannot be invoked correctly** because `days` is not in its provider schema.
- Prompt claim checked: `lowGeneratorReserveAlert` is not test-only. It has production callers in `operations.ts` (`get_power_status`) and `observe-views.ts` (alert fan-in). Refuted.

## Findings

- **AF-H1 (High)** — `report_grid_outage` provider schema omits `days` (and `cause`/`extend`); the handler reads only `days`, so every schema-conforming call returns `VALIDATION_ERROR`.
- **AF-M5 (Medium)** — no grid-electricity charge for automation load. 3 kW × 24 h × 365 = 26,280 kWh/yr; at the published 8¢/kWh buy tariff that is 210,240¢/yr absent from the economics. `POWER_BUY_CENTS_PER_KWH` is used only by energy-contract settlement, not by automation operation.
- **AF-L6 (Low)** — `get_power_status` always returns `enablingTool: 'settle_power_export'`, even when the actionable problem is an outage or low fuel.

Back to the [pack index](README.md).
