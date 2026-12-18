# Stage 7 - Power and load

**Verdict: Partially functional.** The 0.5 kW load, the single availability
gate, the outage advance and the fuel burn are live and shared. The status
surface is weaker: `get_power_status` always advertises `settle_power_export`
as the enabling tool even during an outage (SC-13), and selling an
automatic-transfer generator zeroes capacity that may belong to an
infrastructure generator (SC-16, power-adjacent).

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | `get_power_status` (`*`, explicit `{generatedKwh}` schema), `report_grid_outage` (`*`, `{days, cause, extend}`), `refuel_generator` (`machinery`, `M/A/E`, `{litres}`), `buy_automation`, `service_automation`. | source-verified |
| Registration / availability predicate | Each has exactly one entry; `report_grid_outage` is always callable in interactive phases, `get_power_status` in every phase. | source-verified |
| Handler | `operations.ts` orders 76/77/79/80 and `infrastructure.ts` order 59.99. | source-verified |
| Engine mutation | `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`, `#installedAutomationLoadKw`, `#advancePowerNight`, `#reportGridOutage`, `#installGenerator`. | source-verified |
| Scheduler / Night caller | `runNightAutomations` calls `advancePowerNight` at the end of every Night; the rule/asset power gates run before it. | source-verified |
| Persisted state / invariants | `extendedSystems.power` validated by `assertLeverageState` (outage bounded by `MAX_OUTAGE_DAYS`, fuel and kW non-negative, export fields paired). | source-verified |
| Observation | `get_power_status` (power, available, generator kW/fuel, autoTransfer, switch condition, low reserve alert, paused read is only in the observation view), `projectInfrastructureView.power` (installed load, reserve hours, paused automation list). | source-verified |
| Ledger / NAV settlement | Generator fuel burns post `utilities`/`cash` on carried outage Nights; refuel posts `fuel_expense`/`cash`; the optional power-availability bucket writes `power.availabilityFactor` into NAV. | source-verified |
| Exact source symbol | `powerAvailable`, `generatorUsable`, `installedAutomationLoadKw`, `automationLoadKw`, `automationLoadWithinBackup`, `advancePowerNight`, `generatorNightFuelLitres` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** The agent can read power, report an outage, refuel, buy
  the generator asset and service it. No caller-supplied kW or fuel price is
  accepted.
- **Registration / availability.** All entries are unconditional on domain
  state.
- **Handler.** `report_grid_outage` validates integer days 1..30 and maps
  `ALREADY_OUT` → `PRECONDITION_FAILED` (extend=true keeps the cause).
- **Engine mutation.** `powerAvailable`: no power seam → true; grid up → true;
  else `generatorUsable && generatorKw × infrastructureFactor ≥ load`.
  `installedAutomationLoadKw` sums `AUTOMATION_POWER_KW` for condition > 0
  assets (camera 0.5). `generatorUsable` needs autoTransfer, kW > 0, fuel > 0,
  a non-failed generator infrastructure asset, and a condition > 0
  automatic-transfer asset if one exists. `advancePowerNight` burns
  `generatorNightFuelLitres(generatorKw, fuel)` and clears the outage.
- **Scheduler / Night caller.** The camera's rule is power-gated before
  execution; `advancePowerNight` runs after, so the Night that ran out of fuel
  is still seen as down by consumers (documented).
- **Persisted state / invariants.** Outage days, fuel, kW and the optional
  availability factor are all validated.
- **Observation.** `get_power_status.available` is the same predicate; the
  observation view lists exactly which serviced automation is paused.
- **Ledger / NAV.** Fuel cost posts once per carried night; the availability
  bucket is opt-in.
- **Exact source symbol / evidence.** `power-system.ts:137-242, 361-434`,
  `automation-assets.ts:276-286` - source-verified.

## Stage checks

| Check | Result |
|---|---|
| `automationLoadKw` reads 0.5 kW from the profile | PASS (`AUTOMATION_POWER_KW.security_camera = 0.5`) |
| `automationLoadWithinBackup` uses the power seam | PASS (delegates to `powerAvailable`) |
| `generatorUsable` gates on capacity, fuel, transfer and infrastructure condition | PASS |
| `powerAvailable` gates load against grid or generator | PASS |
| Grid outage with insufficient backup yields `power_unavailable` | PASS for the rule loop (notice with enabling text); the camera's deterrence is silently removed but `pausedAutomation` discloses it in the observation view |
| Agent can see the load | PASS (`totalLoadKw`, `installedAutomationLoadKw`) |
| Agent is shown the next enabling tool | PARTIAL (SC-13): `get_power_status.enablingTool` is always `settle_power_export` |

## Findings

- **SC-13 (Low):** misleading enabling tool in the power status, plus missing
  paused-automation detail in `get_power_status` and missing per-asset
  binding/last-run in `get_automation_status`.
- **SC-16 (Low):** `sellAutomationAsset` clears `generatorKw`, fuel and
  autoTransfer when the automation generator is sold, even if an
  infrastructure generator also contributed capacity.
