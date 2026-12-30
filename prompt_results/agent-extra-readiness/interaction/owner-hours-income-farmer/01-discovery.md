# Discovery

## Scope

Confirm `get_owner_status` exposes workload and hours and `record_ancillary_income` is provider-visible.

## Source

### `get_owner_status`

- Registry entry: `src/farmbench/tools/registry/observe.ts` (order 71, domain `observe`, action `get_owner`, `phase: '*'`, `readOnly: true`, `agentSafe: true`).
- Availability predicate: phase `'*'` → present in `toolsForPhase` for every phase; also admitted by `availableToolsForState(state, phase)` and `providerVisibleTools()`.
- Input schema: generic read aliases (`cursor`, `days`, `from_day`, `limit`, `mode`, `operator_id`, `to_day`, `year_index`, `zone_id`); no domain arguments required.
- Handler: `invoke: (state) => ({ state, code: 'OK', data: ownerStatusPayload({ wellbeing: state.extendedSystems?.wellbeing }) })` — read-only, no state mutation, no ledger posting.
- Observation returned (probe, seed 1, day 1 morning): `score: 100`, `band: "good"`, `slipRate: 0`, `restDayRecommended: false`, `hoursWorked: 0`, `fatigue: 0`, `stress: 0`, `sleepDebt: 0`. `ownerStatusPayload` (`src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`) delegates to `ownerStatus` and adds `fatigue`, `stress`, `sleepDebt`.
- Invariant: owner status reports operational workload (hours, fatigue, rest need), not personal-life events; `wellbeing-system.ts` has no owner injury/illness/retirement paths.

### `record_ancillary_income`

- Registry entry: `src/farmbench/tools/registry/finance.ts` (order 59, domain `finance`, action `record_ancillary`, `phase: 'M/A/E'`).
- Availability predicate: phase-gated to morning/afternoon/evening. Probe: `providerVisibleTools()` contains it; `toolsForPhase('morning')` contains it; `toolsForPhase('night')` does **not**; `availableToolsForState(state, 'morning')` contains it.
- Input schema (provider-visible view): closed object (84 properties) with both camelCase and snake_case aliases for the handler args — `offFarmHours`, `wage_cents_per_hour`/`wageCentsPerHour`, `offerId`, `work_order_id`/`workOrderId`, `machine_id`/`machineId`, `owner_hours`/`ownerHours`, `daysLate`, `completed`, `clientId`, `fuelCents`, `laborCents`, `wearCents`, `travelCents`.
- Companion custom-work tools: `quote_custom_job` and `accept_custom_job` in `src/farmbench/tools/registry/market-channels.ts` (orders 78.5/78.6, phase `M/A/E`).

## Scope guardrail

Wage eligibility is governed only by owner hours and the 12-hour conflict check. Worker injury/illness stay staffing constraints via `src/farmbench/engine/labor.ts#workerAvailable` (checks `injury`, `illness`, `timeOffDays`, `fatigue`, `shiftHours`), not via ancillary income.

## Evidence class

- `source-verified`: registry entry, phase predicate, handler wiring, payload shape.
- `runtime-probed`: seed-1 `createRun` + `createSession` + `invokeTool` for visibility and `get_owner_status` data.

