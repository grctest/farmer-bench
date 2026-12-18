# Stage 1 - Identity, service ID and how the agent discovers baling

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe was authorized; runtime behaviour is **not re-probed**.

## Verdict

**Pass with gaps.** The service id is exactly `baling`, every mandated constant is present with the mandated value, `hire_contractor` and `get_contractor_market` each expose it once, and `get_machinery_status`/`get_shared_market` publish contractor capacity with `contractorSource`. Gaps: `get_shared_market` cannot quote baling (BAL-07), several handler-read hire arguments are absent from the provider schema (BAL-12), `get_contractor_rate` cannot be used as documented (BAL-14), and the spec's "9-week-ahead" scan is an 8-week surface (BAL-15).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_contractor` (`service`/`operation`, `fieldId`/`field_id` required; generated closed schema) | `machineryToolEntries`, order 72, phase `M/A/E`, `available: externalLaborAllowed` | `hireContractorToolEntry.tool.invoke` | none at registration | none | none | listed in `get_contractor_market`; hidden when external labour is off | none | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | source-verified |
| Exposed | `get_contractor_market` (no meaningful args) | `machineryToolEntries`, order 71.9, phase `*` | `contractorMarketView` read | none | none | none | 9 services x 8 weeks, booked/remaining/rate/index, `nextWeekWithCapacity` | none | `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` | source-verified |
| Exposed | `get_machinery_status` (no args) | `machineryToolEntries`, order 43, phase `*` | reads fleet + `contractorMarketView(state, seed, 8)` | none | none | none | 8 weeks per service incl. `weeks` and `nextAvailableWeek` | none | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Exposed | `get_shared_market` (`service`/`contractor_service`/`contractorService`) | foundation group, order 136, phase `*`, hand-written closed schema | `sharedMarketReport` | none | none | none | `contractorSource` = `npc_arena` or `seeded_regional_market`; capacity rows exclude `baling` | none | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | source-verified |
| Reachable | Same tools | `externalLaborAllowed(state)` defaults true (`runConfig.allowExternalLabor !== false`) | - | - | - | `runConfig.allowExternalLabor` | `Observation.allowExternalLabor` | - | `src/farmbench/engine/labour-management.ts#externalLaborAllowed` | source-verified |
| Executed | - | - | - | No booking is created in this stage | - | - | - | - | - | not applicable |

## Trace

### 1. Service identity and constants

- `ContractorService` is a closed nine-id union including `'baling'`: `src/farmbench/engine/contractor-capacity.ts#ContractorService` (lines 14-24).
- `CONTRACTOR_SERVICE_IDS` lists the same nine ids including `baling` (lines 26-37).
- `CONTRACTOR_SERVICE_LABELS.baling = 'Custom baling'` (lines 39-52).
- `CONTRACTOR_SERVICE_ENABLING_TOOL.baling = 'manage_forage'` (lines 54-70), read through `contractorServiceEnablingTool`.
- `BASE_RATE_CENTS.baling = 1400` (lines 79-90).
- `PEAK_WEEK.baling = 24` (lines 92-104).
- `SEASON_SPREAD_WEEKS = 3` (one shared constant, lines 106-107).
- `BASE_POOL_CREW_DAYS.baling = 30` (lines 109-120).
- `CONTRACTOR_CANCELLATION_PCT = 0.25` (lines 122-123).
- `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` in `src/farmbench/engine/commercial-helpers.ts` (line 13), re-exported by contractor-capacity (line 12). 1400 x 2.5 = 3500 cents/acre.

All mandated values are the values actually consumed by `contractorPoolCrewDays`, `contractorBookedShare` and `contractorRate`; none is a decorative constant.

### 2. Operation mapping

`CONTRACTOR_SERVICES` in `src/farmbench/tools/registry/machinery.ts` (lines 401-411) is a local nine-service list including `baling`, used by `contractorMarketView`. There is **no `operation` field on the service catalog**: the baling-to-`bale_straw` mapping is a local `opMap` inside the hire handler (`hire-contractor.ts` lines 789-800, `baling: 'bale_straw'`). The settlement-side `contractorBookingWorkOrder` maps `baling` to the `haul` default (coop-system lines 852-871), which is unreachable only because baling is recorded-only (see Stage 2). This is catalog drift recorded as BAL-13.

### 3. Tool registration and schema

- `hire_contractor` is registered once through `machineryToolEntries` (machinery.ts line 1982) which `TOOL_REGISTRY` spreads once (`registry.ts` lines 71 and 189). `TOOL_BY_NAME` throws on any duplicate name (`registry.ts` lines 907-917), so a shadow registration would fail at module load.
- `get_contractor_market` is registered once at order 71.9 (machinery.ts lines 1946-1981) and exported as `getContractorMarketToolEntry` (lines 2044-2047).
- `hire_contractor` uses a generated closed schema: `fallbackArgKeysFor('hire_contractor')` merges the generated table with `COMMON_TOOL_ARG_KEYS` and `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS.hire_contractor` (`src/farmbench/tools/input-schema-fallbacks.ts` lines 1401-1420 and 1377-1397), then `withRequiredArgs` adds the `[service|operation]` and `[fieldId|field_id]` alternatives (`src/farmbench/tools/registry.ts` lines 490-519).
- Handler-read arguments **not advertised** by that schema: `headerId`/`header_id`/`header`, `cylinderConcaveMm`/`cylinder_concave_mm`/`cylinderConcave`, `fanRpm`/`fan_rpm`/`fanSpeed`, `groundSpeedKph`/`ground_speed_kph`/`groundSpeed`, `rotorSpeedRpm`/`rotor_speed_rpm`/`rotorSpeed`, `sieveOpeningMm`/`sieve_opening_mm`, `expiredStockOverride`/`expired_stock_override`, `seed_units`, `seed_lot_id`, `rateLPerAc`. The handler reads each of them (`hire-contractor.ts` lines 923-947, 1078-1081, 632-640, 1001-1005). Recorded as BAL-12.
- `get_shared_market` declares its own schema with `service`, `contractor_service` and `contractorService` bounded by `PUBLISHED_CONTRACTOR_SERVICES` (`foundation.ts` lines 218-239). That list is `['till','plant','combine_harvest','spraying','hauling','trucking','tiling']` (`advanced-systems.ts` lines 178-187) - **no `baling`** - so the enum and the handler (lines 1238-1253) reject `service: 'baling'` with `VALIDATION_ERROR` and `allowedServices`. Recorded as BAL-07.

### 4. Availability predicate and external labour

Three layers agree that the hire is unavailable when external labour is disabled:

1. the tool's own `available: externalLaborAllowed` (`hire-contractor.ts` line 206);
2. `availableToolsForState`'s explicit `hire_contractor` gate (`registry.ts` lines 1071-1073);
3. the dispatcher's `EXTERNAL_LABOR_GATED_TOOLS` check returning `EXTERNAL_LABOR_DISABLED` (`src/farmbench/runner/dispatcher.ts` lines 1194-1207; set in `src/farmbench/tools/tool-codes.ts` lines 93-100).

`externalLaborAllowed` returns true unless `runConfig.allowExternalLabor === false` (`labour-management.ts` lines 148-150), and the observation publishes the same value as `allowExternalLabor` (`observe.ts` line 4376). No shipped CLI flag writes the field, so the gate is reachable through the API/restored state, not through the CLI; that is a reachability note, not a defect.

### 5. Discovery readouts

- `get_machinery_status` publishes 8 weeks x 9 services with `poolCrewDays`, `bookedCrewDays`, `seededBookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `quotedRateCentsPerAcre`, `index`, `availableCrewDays` and a per-service `nextAvailableWeek` (machinery.ts lines 441-498 and 659-665). `baling` is included because `CONTRACTOR_SERVICES` includes it.
- `get_contractor_market` publishes 8 weeks x 9 services plus `contractorScore` and `cancellationPct` (machinery.ts lines 1955-1978).
- `get_shared_market` publishes `contractorSource` (`npc_arena` when the competitor arena has competitors, otherwise `seeded_regional_market`) and a seven-service capacity list (foundation.ts lines 928-1011; advanced-systems.ts lines 3042-3067). Baling is absent from both the detailed block and the list.
- `Observation.contractor` publishes baling quotes at runtime (observe-views.ts lines 5726-5730 and 5792-5799) although the declared `Observation` type omits them (BAL-11).
- `get_contractor_rate` (markets, order 38) is still registered, but its provider schema does not carry `service` or `weekIndex`, both of which its handler reads (`src/farmbench/tools/registry/markets.ts` lines 297-353; generated keys in `input-schema-fallbacks.json`). Recorded as BAL-14.

### 6. Horizon

The spec describes a "9-week-ahead booking scan". Source exposes and scans eight weeks: `contractorMarketView(state, seed, 8)`, `weekCount = 8` in `get_contractor_market`, and the booking horizon refuses `startWeek > currentWeek + 7` (`hire-contractor.ts` lines 503-537), pinned by `tests/contractor-quote.test.ts` lines 64-79. Recorded as BAL-15.

## Findings

- BAL-07 (Medium) - `get_shared_market` omits baling.
- BAL-12 (Low) - provider schema omits handler-read hire arguments.
- BAL-13 (Low) - duplicated service/label tables and operation mapping.
- BAL-14 (Low) - `get_contractor_rate` cannot express `service`.
- BAL-15 (Low) - 9-week spec vs 8-week source.

## Not re-probed

No dispatcher call was made. Whether the provider schema rejects `service: baling` at runtime follows from the declared enum and the handler's own check, but is labelled source-derived, not runtime-probed.
