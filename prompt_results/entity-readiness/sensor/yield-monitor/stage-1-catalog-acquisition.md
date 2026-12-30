# Stage 1 — Catalog identity and acquisition

## Scope

The `yield_monitor` row in `SENSOR_CATALOG` with its price, accuracy and field scope is exposed through `get_sensors` and `buy_sensor`; a caller-forged id or price is rejected.

## Gate result

| Gate | Result | Basis (evidence class) |
|---|---|---|
| Exposed | **PASS (with Low drift)** | One `buy_sensor` entry (`info-economy.ts:273-426`, order 79) and one `get_sensors` entry (`:428-465`, order 79.5), domain `observe`, phase `*`, no placeholder; spread into `TOOL_REGISTRY` (`registry.ts:146`) and admitted by `isAgentAdmitted`/`providerVisibleTools`. Schema generated (`registry.ts#fallbackInputSchema`) admits `sensorId`, `field_id`/`fieldId`, `quantity` (`source-verified`). |
| Reachable | **PASS** | No `available` or `prerequisite` predicate; not in `LIVESTOCK_ONLY_TOOLS`; `phase: '*'` (`isToolAvailableInPhase`, `registry-types.ts:152-163`). Cash/owner-hours checks are explicit (`info-economy.ts:367-383`) (`source-verified`). |
| Executed | **PASS** | `validateToolArgs` (`runner/tool-validation.ts:252`) validates against `validationSchemaFor('observe', true)`; handler resolves `sensorDefinition` (`info-sensors.ts:126-133`), creates the record, posts `payCash` and writes both seams (`info-economy.ts:384-423`) (`source-verified`). |
| Effective | **PASS** | Catalog row: cost 42,000¢, `installOwnerHours` 2, `coverageAcres` 120, `lifetimeDays` 3,650, `noiseMultiplier` 0.6 (`info-sensors.ts:59-70`); `buy_sensor` debits exactly `sensor.costCents * quantity` with quantity forced to 1 (`:339-367`) (`source-verified`). |
| Observable / recoverable | **PASS (with Low drift)** | `UNKNOWN_ID` returns the available catalog ids (`:288-295`); `VALIDATION_ERROR` names `field_id` for a missing field (`:306-315`); `UNKNOWN_FIELD` (`:320-326`); `DUPLICATE_SENSOR` (`:348-358`); `LIMIT_REACHED` (`:360-366`); `INSUFFICIENT_FUNDS` names `borrow_operating_line` (`:368-378`); `NO_OPERATOR` carries hours (`:380-383`). `get_sensors` returns active, expired, catalogue and authority (`:442-461`) (`source-verified`). |
| Settled / durable | **PASS** | `payCash` posts a single `equipment`/`cash` ledger pair (`info-common.ts:55-84`); `get_sensors` reads persisted `info.sensors`; state mirror also written (`:406-409`) (`source-verified`). |
| Repeatable / economical | **PARTIAL** | Repeat purchase is blocked per sensor+field and after 40 active units; a purchase is affordable (42,000¢ of 10,000,000¢ starting cash) and NAV-neutral (`tests/unit/tools/information-economy.test.ts:64-87` asserts `computeNav ≤ startingNav` for all five sensors — committed artifact). ROI depends on the strip-trial decision and was not probed (`historical`/`committed-artifact`). |

## End-to-end trace

| Step | Detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + schema | `buy_sensor` (`sensorId` \| `sensor_id`?, `field_id`/`fieldId`, `quantity`); `get_sensors` (read) | `info-economy.ts:273-426`, `:428-465`; generated schema `registry.ts#fallbackInputSchema` | source-verified |
| Registration | Order 79 / 79.5, domain `observe`, phase `*`; single registration, no alias shadow | `registry.ts:146`; `TOOL_REGISTRY` duplicate-name throw | source-verified |
| Availability | No `available`/`prerequisite`; always offered in every phase for this domain | `registry.ts#availableToolsForState:1092-1150` | source-verified |
| Validation / normalization | `normalizeToolArgKeys` mirrors snake→camel; per-domain closed validation schema; `callerAttestationIgnoredArgs` | `registry-types.ts:354-400`; `tool-validation.ts:252-330` | source-verified |
| Handler | `sensorDefinition(sensorId)`; quantity floor; field required for `coverageAcres !== null`; existing field check; duplicate check; cap; cash; hours; `createInstalledSensor`; `payCash`; `withInfo`; mirror | `info-economy.ts:281-424` | source-verified |
| Engine mutation | `SENSOR_CATALOG` → `InstalledSensor` (expiry = install + 3,650 days); `InstalledSensor` + `SensorState` appended; cash debited | `info-sensors.ts:59-70`, `:147-171`; `info-records.ts:28-56` | source-verified |
| Scheduler / Night | None required (synchronous install) | — | source-verified |
| Persisted state | `extendedSystems.infoNetwork.sensors[]` and `state.sensors[]`; owner hours in `wellbeing.workedHoursToday` | `info-economy.ts:399-410`; `info-common.ts:35-52` | source-verified |
| Observation / alert | `get_sensors`, `get_info_network`, `get_observation.info.sensorCoverage` | `info-economy.ts:442-461`, `:144-170`; `observe.ts:5680-5700`, `:1625-1636` | source-verified |
| Ledger / NAV | One `equipment` debit / `cash` credit of 42,000¢; `sensorCapitalCents` adds 42,000¢ while live → NAV-neutral | `info-common.ts:55-84`; `scoring.ts:389-406`, `:915-916` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `yield_monitor` row price 42,000¢, 2 h, 120 ac, 3,650 d, 0.6 noise | source-verified | `info-sensors.ts:59-70` |
| Unknown id rejected with `UNKNOWN_ID` + available list | source-verified | `info-economy.ts:284-296` |
| No caller-settable price (schema admits only handler-read keys; `costCents` not read) | source-verified | `info-economy.ts:281-367`; `fallbackInputSchema` |
| `quantity > 1` rejected (`DUPLICATE_SENSOR`) | source-verified | `info-economy.ts:339-358` |
| `get_sensors` lacks the advertised per-focus multiplier | source-verified | `info-economy.ts:434-461` (see YM-08) |
| Bundled catalog contradicts the tool catalog | source-verified | `catalog/data/sensors/sensors.json:30-49` (see YM-05) |
| Buying never mints NAV | committed-artifact | `tests/unit/tools/information-economy.test.ts:64-87` |
| Purchase is affordable at the standard opening | source-verified | `scenario.ts:80` (cash 10,000,000¢) |

## Findings in this stage

- **YM-05 (Medium):** bundled catalog disagreement on price/scope.
- **YM-08 (Low):** `get_sensors` metadata drift.
- **YM-09 (Low):** handler/schema alias drift.
- **YM-11 (Low):** `lat.md/tool-plumbing.md` stale quantity range.

## Stage verdict

**Fully functional (source-verified)** for the acquisition mechanics, with Low metadata drift and one Medium bundled-catalog contradiction outside the provider path.
