# Stage 7 - Power and load

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: the power arithmetic is source-derived and is *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | `report_grid_outage`, `get_power_status`, `refuel_generator`, `get_automation_status`, `buy_automation`. `report_grid_outage`'s exported schema omits `days` and offers `daysRemaining`; `cause`/`extend` are rejected at dispatch. | `src/farmbench/tools/registry/operations.ts` 930-1044; `src/farmbench/tools/registry/infrastructure.ts` 754-841; committed `docs/reference/tools/operations-7.json` | source-verified / committed-artifact |
| Registration/availability predicate | `report_grid_outage`/`get_power_status` phase `*`; `refuel_generator` phase `M/A/E`; all admitted with no prerequisite. | `operations.ts` 932-939, 975-985; `infrastructure.ts` 756-761 | source-verified |
| Handler | `report_grid_outage` reads `days` (number only), `cause` and `extend`, calls `reportGridOutage`, maps `ALREADY_OUT` → `PRECONDITION_FAILED`, and returns `powerAvailable`. `refuel_generator` needs `generatorKw > 0`, cash and positive whole litres. | `operations.ts` 939-970; `infrastructure.ts` 770-839 | source-verified |
| Engine mutation | `reportGridOutage` sets `gridUp:false`, `outageDaysRemaining` 1-30, `cause`; `advancePowerNight` decrements one per Night, burns fuel, posts fuel cost and flips `gridUp` at 0. `installGenerator` adds kW/fuel and sets `autoTransfer`. | `power-system.ts#reportGridOutage` (246-325), `#advancePowerNight` (361-434), `#installGenerator` (477-521), `#MAX_OUTAGE_DAYS` (116) | source-verified |
| Scheduler/Night caller | `runNightAutomations` evaluates rules against the outage, then `advancePowerNight`. | `automation.ts` 768-783, 820-835, 857-859 | source-verified |
| Persisted state/invariants | `PowerState` fields validated (outage 0-30, kW/fuel finite non-negative); `availabilityFactor` parity when the bucket is enabled. | `invariants-extra.ts` 350-407, 446-463 | source-verified |
| Observation | Power block: grid, cause, remaining, kW, fuel, autoTransfer, installed load, reserve hours, paused automation; alerts for outage and zero fuel; deadline `generator_refuel`. | `observe-views.ts` 2898-2916, 5035, 5080-5086; `observe-alerts.ts` 939-965, 1713-1722, 3239-3252 | source-verified |
| Ledger/NAV settlement | Fuel burn posts `utilities`/`cash` (`fuelDeliveryCostCents(litres)`); `refuel_generator` posts `fuel_expense`/`cash`; optional power-availability NAV bucket. | `power-system.ts` 361-434; `infrastructure.ts` 803-831; `scoring.ts` (680-687) | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| The switch's own load is 0 kW. | `AUTOMATION_POWER_KW.generator_auto_transfer = profile.powerKw = 0` (`automation-profiles.ts` 147, 189-198). | source-verified |
| `automationLoadKw` is the serviced fleet's rated draw. | `installedAutomationLoadKw` (`power-system.ts` 160-167). | source-verified |
| `powerAvailable` is grid supply OR a usable automatic-transfer generator whose capacity covers the load. | `powerAvailable` (233-242); `generatorUsable` (137-157). | source-verified |
| A grid outage with insufficient backup yields `power_unavailable`. | `automation.ts` 768-783 (load 34 kW vs 20 kW ⇒ false); `p2-capacity-night-controls.test.ts` (read, not run) exercises 3 kW vs 1 kW. | source-verified |
| Fuel burn is `max(1, ceil(min(0.05 × generatorKw, fuel)))` litres per carried night; 20 kW = 1 L. | `generatorBurnForNight` (332-338), `generatorNightFuelLitres` (347-354), `GENERATOR_BURN_L_PER_KW_NIGHT` (90). | source-verified |
| The two-night reserve alert exists and is wired. | `GENERATOR_LOW_RESERVE_NIGHTS = 2` (100), `lowGeneratorReserveAlert` (805-828), callers `operations.ts` 1017 and `observe-views.ts` 5035. | source-verified |
| With a 200 L reserve and 1 L/night, the alert needs fuel < 2 L after 199 carried nights. | 200 / 1 = 200 nights ≥ 2 (`lowGeneratorReserveAlert` 812-818). | source-derived |
| `generatorReserveHoursForState` returns 0 at zero automation load. | `loadKw <= 0 → 0` (`power-system.ts` 176-177). | source-verified |
| `loadWithinBackup` equals `powerAvailable`, so it is true while the grid is up even if backup capacity is short. | `automationLoadWithinBackup` (`automation-assets.ts` 284-286). | source-verified |

## Findings

### GAT-02 - `report_grid_outage` schema hides `days`, advertises `daysRemaining`, and rejects `cause`/`extend` (High)

The handler reads `input['days']`, but `mutationToolArgKeys` drops `days` (the description never says "day") and keeps `daysRemaining` (it contains "remaining"). The committed exported schema confirms: properties are `action`, `daysRemaining`, `head_count`, `hiveCount`, `nightMove`, `payForSandbags`, `verb`, `dry_run` - no `days`. A schema-following agent therefore calls with `daysRemaining`, which the handler ignores (`days` becomes `NaN`) and `reportGridOutage` rejects with `VALIDATION_ERROR`. The description also advertises `extend=true` and `cause`, but neither key exists in the dispatch validation key set, so dispatch rejects them with "must NOT have additional properties"; `reportGridOutage`'s extend branch (277-305) is unreachable from any public tool.

- **Fix:** give `report_grid_outage` a declared schema in `operations.ts` with `days` (required, integer 1-30), optional `cause` (string) and optional `extend` (boolean), and drop `daysRemaining`; alternatively add `days`, `cause`, `extend` to `TOOL_ARG_KEYS_BY_NAME` and `REQUIRED_TOOL_ARGS`.
- **Positive regression:** `report_grid_outage {days: 3}` persists a 3-night outage (`gridUp:false`, `outageDaysRemaining:3`); a second call with `extend:true` during it raises the remaining count and keeps the cause.
- **Negative regression:** `{days: 0}` and `{days: 31}` return `VALIDATION_ERROR` with the power state unchanged, and `{daysRemaining: 3}` is either admitted as an alias or refused as an unknown key - never silently ignored.

### GAT-06 - `loadWithinBackup` is vacuously true while the grid is up (Medium)

`automationLoadWithinBackup` delegates to `powerAvailable`, which returns true whenever `gridUp`. With a 20 kW generator and 34 kW of serviced automation, `get_automation_status.loadWithinBackup` reports `true` on an ordinary day, so the agent gets no warning before an outage. The backup-capacity comparison inside `powerAvailable` runs only during an outage.

- **Fix:** publish a separate `backupCoversLoad: generatorKw >= totalLoadKw` (and keep `powerAvailable`), or make `automationLoadWithinBackup` compare capacity whenever a generator (or load) exists.
- **Positive regression:** grid up, load 34 kW, generator 20 kW → `backupCoversLoad: false` with the kW numbers.
- **Negative regression:** load 10 kW with the same generator → `true`; zero load with no generator → `true` (no backup needed).

### GAT-07 - Reserve hours read zero at zero load, contradicting the reserve alert (Medium)

`generatorReserveHoursForState` divides fuel by automation load and deliberately returns 0 when load is 0. A fresh switch (0 kW load, 200 L fuel, 20 kW) therefore publishes `generatorReserveHours: 0`; the web client converts it to `nightsLeft: 0` and renders "under a tenth of a night" in danger tone, while `lowGeneratorReserveAlert` is silent (200 nights remaining). Two reserve authorities disagree on the same state.

- **Fix:** report reserve against the generator's own capacity burn (`generatorNightFuelLitres(generatorKw, fuelL)`), or publish a labelled `no_load` state instead of 0 (`power-system.ts#generatorReserveHoursForState`), and align `power-plan.ts`/`power-panel.tsx` with the alert.
- **Positive regression:** fresh 20 kW/200 L switch with no other automation shows 200 nights (or "no load") and no danger tone.
- **Negative regression:** 1 L of fuel shows 1 night and the `GENERATOR_LOW_RESERVE` alert with `refuel_generator`.

### GAT-14 - `refuel_generator` does not draw from the yard diesel supply it names (Low)

The tool description says "Refuel ... from the yard diesel supply", but the handler posts a fresh delivered-fuel cost (`fuelDeliveryCostCents(litres)`) to `fuel_expense`/`cash` and raises `generatorFuelL` without touching the yard tank or any diesel inventory lot.

- **Fix:** draw the litres from the diesel inventory lots (the same basis as `yardDieselLitres` in `machinery-logistics.ts`) and price what was consumed; refuse with the enabling tool when the yard is short.
- **Positive regression:** diesel lots hold 500 L; `refuel_generator {litres:100}` leaves 400 L and posts no new delivery charge.
- **Negative regression:** empty yard returns `INSUFFICIENT_FUNDS`/stock refusal naming `refuel` or `order_inputs`, and `generatorFuelL` is unchanged.
