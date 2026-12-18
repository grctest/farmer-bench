# Stage 10: Failure modes and recovery

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `report_grid_outage` (order 79, `phase:'*'`), `refuel_generator` (order 59.99, `M/A/E`), `get_power_status`, `repair_infrastructure_asset` are registered once |
| Reachable | PARTIAL | primary `days` argument is reachable; advertised `extend`/`cause` are not in the provider or dispatch schema (GN-01) |
| Executed | PASS | engine `reportGridOutage`, `advancePowerNight`, `refuel`, `repair` all mutate state |
| Effective | PASS | grid down stops powered automation; fuel burn and exhaustion notices; repair restores power |
| Observable and recoverable | PASS | specific codes and enabling tools for each mode |
| Settled and durable | PASS | ledger fuel/refuel postings, persisted power/asset state, invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace (source-verified)

- **Public tool / action + exact schema.** `report_grid_outage` (operations.ts:933–971, `order 79`, `domain 'operations'`, `phase '*'`) has **no explicit `inputSchema`**; its generated provider keys from `input-schema-fallbacks.json#tools.report_grid_outage` are only `['action','days']`. Its handler nevertheless reads `input['days']`, `stringArgAny(input,'cause')` and `input['extend'] === true`. `refuel_generator` (infrastructure.ts:757–840, `domain 'machinery'`, `M/A/E`) declares `inputSchema: {type:'object', additionalProperties:false, properties:{litres:{type:'number'}}}`; handler reads `litres` as a positive safe integer, checks `generatorKw > 0` and cash, posts `fuel_expense`/`cash` and raises `generatorFuelL`.
- **Registration / availability predicate.** Single entry each; `phase '*'` for outage/status reads, `M/A/E` for refuel/repair; no placeholder.
- **Handler / engine mutation.** `src/farmbench/engine/power-system.ts#reportGridOutage` (246–325) validates `days` 1..`MAX_OUTAGE_DAYS` (30), rejects a second outage with `ALREADY_OUT` unless `extend`, normalizes `cause`, sets `gridUp:false`, `outageDaysRemaining`, `autoTransfer`, applies the availability bucket. `#advancePowerNight` (361–434) decrements remaining nights, burns `generatorNightFuelLitres` (`0.05 L/kW-night`, cap `generatorBurnForNight`, 1 L floor) when `generatorUsable`, posts utilities/cash fuel cost, emits `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator`, and restores `gridUp` when remaining hits 0. `#repairInfrastructureAsset` (stage 5) restores condition/failed.
- **Scheduler/Night caller.** `automation.ts:859` calls `advancePowerNight` after rule evaluation; `events.ts:1151–1175` calls `reportStormGridOutage`/`reportGridOutage` for storm events; `get_power_status` and `observe-alerts.ts#namedDeadlines`/alerts publish the outage and fuel state.
- **Persisted state and invariants.** `extendedSystems.power.*`, `outageDaysRemaining`, `generatorFuelL`, ledger postings; `assertPowerAvailabilityParity` on opt-in runs; full `assertStateInvariants` at night close.
- **Observation/alert.** `OUTAGE_FUEL_EXHAUSTED` → `refuel_generator`; `generator_refuel` deadline (`observe-alerts.ts:955–962`); `GENERATOR_LOW_RESERVE` alert (`get_power_status`, observation); `POWER_UNAVAILABLE` notice with `get_power_status`.
- **Ledger/NAV settlement.** Fuel burn posts utilities debit/cash credit; refuel posts fuel_expense debit/cash credit; failed repair paths return `state` unchanged and mint no cash/condition.

## Failure-mode inventory (source-verified)

| Mode | Rejection / notice | Enabling tool | Non-destructive? |
|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` | `inspect_infrastructure_asset` | yes (notice + stamp only) |
| Failed generator | `INFRASTRUCTURE_FAILED` + kind code, ids | `repair_infrastructure_asset` | yes (state change + notice) |
| Powered automation shed | `POWER_UNAVAILABLE` / `power_unavailable` reason | `get_power_status`, `refuel_generator` | yes, no output |
| Fuel exhausted | `OUTAGE_FUEL_EXHAUSTED` | `refuel_generator` | yes |
| Low reserve (<2 nights) | `GENERATOR_LOW_RESERVE` | `refuel_generator` | yes, advisory |
| Storm damage at 40 cap | `STRUCTURE_STORM_DAMAGE` with ids | `repair_infrastructure_asset` | yes |
| Rejected repair (no cash / no work order) | `INSUFFICIENT_CASH` / `PRECONDITION_FAILED` / `NO_REPAIR_NEEDED` | `borrow_operating_line` / `start_work_order` | yes, `state` unchanged |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (structure sale, not generator) | `pay_off_lien` / `release_lien` | yes |

## Entity-specific checks / finding

- **GN-01 (Medium):** the `report_grid_outage` description (operations.ts:937–938) advertises "`extend=true` keeps the prior outage cause and the larger remaining count", and the handler branches on `extend` and `cause` (941–945). Neither key exists in `input-schema-fallbacks.json#tools.report_grid_outage` (`['action','days']`), in `ALL_TOOL_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS`, nor in `registry.ts#VALIDATION_ARG_KEYS` (638–653). Because generated mutation tools validate against `validationSchemaFor(domain, true)` with `additionalProperties: false` (`registry.ts:259–279, 876–885`), an agent cannot supply `extend` or `cause` through the dispatcher: the provider cannot express them and dispatch rejects them as unknown keys. The advertised outage-extension branch is therefore dead from the public surface. `cause` is additionally echoed in `ignoredArgs` when the engine stores a normalized cause. Fix detail in findings-and-fixes.md.

## Findings

- GN-01 (Medium) — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
