# Findings and fixes - storm-outage automation

Severity is judged for an AI agent playing a 365-day season through the public tools: can it see an outage, keep critical systems alive, and be rewarded for continuity?

Counts: Critical 0, High 1, Medium 5, Low 3.

| Id | Severity | Summary |
|---|---|---|
| SOA-01 | High | Persona profit lens is a power-availability proxy plus a static electricity lot; no 365-day continuity comparison |
| SOA-02 | Medium | The scored power signal is a terminal one-day snapshot, not a season integral |
| SOA-03 | Medium | Generator fuel burn ignores the load carried and burns while unable to carry it |
| SOA-04 | Medium | Campaign outage steps ignore their declared duration and collide as `ALREADY_OUT` |
| SOA-05 | Medium | `power_outage` playbook `start_generator` changes no power state; `check_cold_chain` stamps every structure |
| SOA-06 | Medium | Most physical systems never consult power despite a published `skip_all` policy |
| SOA-07 | Low | `report_grid_outage extend` is unbounded across the year and caller-controlled |
| SOA-08 | Low | Selling the transfer-switch asset leaves a registered infrastructure generator behind |
| SOA-09 | Low | Skip reasons collapse "no generator", "too small" and "no fuel" into `power_unavailable` |

## SOA-01 - Profit lens is a power proxy

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1020-1026`; `powerLens` `:609-646`.
- **Why it matters:** the arms are labelled `grid-up`/`outage`, but the transform sets `power.availabilityFactor`, adds an automation asset and rewrites an electricity lot value - no outage, no skipped rule, no fuel.
- **Exact fix:** add an outage-transform lens that sets `extendedSystems.power = { gridUp: false, outageDaysRemaining: 5, generatorKw, generatorFuelL, autoTransfer: true }` on a state with automation assets and prices skipped work plus fuel; or add a fixed-seed driver arm and publish the artifact.

## SOA-02 - Terminal power snapshot

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/scoring.ts:1225-1236` (`uptimeConditionAdjustment`), `:718-722` (`powerContinuityCents`).
- **Why it matters:** only the final state is priced; outage history and skipped work across the year are invisible to NAV, so continuity is not actually rewarded.
- **Exact fix:** persist a bounded yearly continuity ledger (outage nights, generated nights carried, litres, rules skipped) and derive the adjustment from `1 - outageNights / 365` (or an equivalent published integral) instead of the instantaneous flag.

## SOA-03 - Fuel burn ignores load

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/power-system.ts:334-342` (`generatorBurnForNight`), `:363-390` (`advancePowerNight` carrying), `:159-175` (`installedAutomationLoadKw`).
- **Why it matters:** a 20 kW generator carrying 1 kW burns as much as one at full load, a generator too small to carry the load still burns fuel, and the infrastructure condition derate is ignored in burn.
- **Exact fix:** `max(1, min(effectiveKw, max(loadKw, 1)) * GENERATOR_BURN_L_PER_KW_NIGHT)`, skip when load is zero, and use `generatorKw * generatorInfrastructureFactor` for the burn basis.
- **Positive regression:** with zero automation load the generator burns no fuel (today it burns 1 L). **Negative regression:** a 20 kW unit carrying up to 20 kW still burns exactly 1 L, and the reserve-hours projection and exhaustion notice stay consistent with the ledger litres.

## SOA-04 - Campaign outage duration ignored

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/events.ts:1145-1156`; `src/farmbench/engine/weather-compound-disasters.ts:37-98`; `src/farmbench/engine/power-system.ts:448-457`.
- **Why it matters:** a `power_outage` step is `ceil(severity*4)` days, not its declared `durationDays`; a same-day derecho already down makes the power step a dropped `ALREADY_OUT`.
- **Exact fix:** derive campaign-step outage days from `durationDays` (bounded by `MAX_OUTAGE_DAYS`) and use `extend: true` when already down, keeping the larger remaining count.

## SOA-05 - Playbook actions are not functional

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/emergency-response.ts:88-103` (playbook), `:188-286` (`applyPlaybookAssetEffect`), `:440-560` (`respondToIncident`).
- **Why it matters:** `start_generator` only records an action and charges 1,800 c; no generator starts and the grid stays down. `check_cold_chain` sets `coldStore: true` on every structure for 1,400 c.
- **Exact fix:** add a `power_outage`/`start_generator` branch that starts the generator (or hands off to `refuel_generator` with the fuel quote and returns the resulting power state), and scope `check_cold_chain` to structures that hold cold-chain product, returning the touched ids.

## SOA-06 - Most systems ignore power

- **Evidence class:** source-verified.
- **Location:** `powerAvailable` consumers in `src/farmbench/engine` (automation, automation-assets, farm-security, herd-work, diversified-enterprises, scoring, power-system); `powerLoadSheddingPolicy` `src/farmbench/engine/power-system.ts:770-800`; e.g. `src/farmbench/engine/water-operations.ts:272-319`.
- **Why it matters:** the published policy is `skip_all`, but stock-water supply, greenhouse climate, milking and drying keep operating as if the grid were up.
- **Exact fix:** thread power into the physically dependent gates or publish a `powerDependentSystems` map that states which systems are intentionally grid-independent.

## SOA-07 - Unbounded extension

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/power-system.ts:288-331`; tool `src/farmbench/tools/registry/operations.ts:834-877`.
- **Why it matters:** `extend: true` can keep the grid down all year with no fee or event binding; the state is caller-controlled.
- **Exact fix:** require an active event/campaign id to extend and cap cumulative extension per crop year.

## SOA-08 - Generator asset residue

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/automation-assets.ts:573-640`.
- **Why it matters:** selling the transfer switch zeroes `generatorKw`/fuel/autoTransfer but a registered infrastructure `generator` asset keeps its NAV and status.
- **Exact fix:** when the last transfer-switch asset is sold, mark or remove the linked generator asset, or report both sources in `get_power_status`.

## SOA-09 - Collapsed skip reasons

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/automation.ts:586-600,713-717,767-775`.
- **Why it matters:** the agent cannot tell whether to refuel, buy capacity or buy a generator from the recorded reason alone.
- **Exact fix:** return a structured reason from the power seam (`grid_down`, `no_generator`, `load_over_capacity`, `no_fuel`) and record it on the execution.
