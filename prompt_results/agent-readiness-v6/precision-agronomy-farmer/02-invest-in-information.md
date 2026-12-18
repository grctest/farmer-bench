# Stage 2 — Invest in information

**Verdict: Partially functional.**

Purchases, field assignment, cash and owner-hour charging, expiry and duplicate guards are all real and state-writing. What is not established is that the paid fidelity changes outcomes enough to pay: the noise multipliers reach observation noise and a small number of bounded settlement channels, but no committed evidence prices the benefit of information (PAF-07).

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Sensor purchase validates catalog id | `buy_sensor` | `info-economy.ts` `buy_sensor` → `info-sensors.ts#sensorDefinition` | source-verified | Pass (`UNKNOWN_ID` with available ids) |
| Field devices require a field | `buy_sensor` | `sensor.coverageAcres !== null` requires `field_id`; unknown field → `UNKNOWN_FIELD` | source-verified | Pass |
| Farm-wide devices ignore field scope | `buy_sensor` | `fieldScope = null` when `coverageAcres === null` | source-verified | Pass |
| Cash is charged | `buy_sensor` | `payCash(..., 'equipment')` posts a balanced ledger entry and re-derives cash | source-verified | Pass |
| Owner hours are charged | `buy_sensor` | `installOwnerHours × quantity` through `addOwnerHours`, capped by 16 h/day `ownerHoursError` | source-verified | Pass |
| One active unit per sensor and scope | `buy_sensor` | `duplicateActiveSensor` → `DUPLICATE_SENSOR`; `quantity > 1` is always a duplicate by construction | source-verified | Pass |
| Lifetime expiry | `buy_sensor` | `createInstalledSensor` → `addInfoDays(installedAt, lifetimeDays)`; `activeSensors` filters on `infoNotExpired` | source-verified | Pass |
| Sensor cap is active-only | `buy_sensor` | `MAX_SENSORS = 40` against `activeSensors(...)` | source-verified | Pass |
| Noise reduction is catalog-owned | `buy_sensor` / `get_sensors` | `SENSOR_CATALOG` multipliers 0.5–0.72; `sensorNoiseMultiplier` multiplies and clamps to a 0.15 floor | source-verified | Pass |
| Subscription validates catalog id | `subscribe` | `subscriptionDefinition` → `UNKNOWN_ID` with available ids | source-verified | Pass |
| Caller cannot set subscription fidelity | `subscribe` | explicit refusal when `noiseMultiplier`/`noise_multiplier` is supplied (`VALIDATION_ERROR`) | source-verified | Pass |
| Subscription is prepaid 365 days | `subscribe` | `createActiveSubscription` expires `durationDays - 1` (inclusive), so a 365-day term is 365 days | source-verified | Pass |
| Duplicate subscription refused | `subscribe` | `hasActiveSubscription` → `ALREADY_ACTIVE`; expired records pruned first | source-verified | Pass |
| Subscription cap | `subscribe` | `MAX_SUBSCRIPTIONS = SUBSCRIPTION_CATALOG.length` (4) | source-verified | Pass |
| Subscription cash and hours charged | `subscribe` | `payCash` + `addOwnerHours(setupOwnerHours)` | source-verified | Pass |
| Sensor status read | `get_sensors` / `list_sensors` | `get_sensors` handler; `list_sensors` is the same handler renamed in `info-value.ts` | source-verified | Pass |
| Subscription status read | `get_subscriptions` | active records, catalog, combined multiplier (explicitly "not per-source") and per-source multipliers | source-verified | Pass |
| Consultation request/status | `manage_consultation` (`request` / `status`) | `consultation.ts` switch → `consultation.ts#requestConsultation` / `consultationsFor`; `request_consultation` is an advertised alias to the same tool (`CONSULTATION_TOOL_ALIASES`) | source-verified | Pass (exact fee/lag bands are catalog/estimate values not re-checked here) |
| Fidelity is economically priced | cross-cutting | `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier` callers are observational except bounded advice/imagery channels; no info lens or counterfactual | source-verified + committed-artifact | **Not established** (PAF-07) |

## Full trace

### 1. Discovery

`buy_sensor` (info-economy order 79), `get_sensors` (79.5), `subscribe` (80), `get_subscriptions` (80.5), `manage_consultation` (consultation group order 92.6) and `list_sensors` (info-value order 96) are each registered once, all phase `*` except `manage_consultation` (`M/A/E`), none gated by an `available()` predicate. `request_consultation` is a tool-name alias, resolved by `TOOL_NAME_ALIASES`/`resolveToolName`, not a second registry entry.

### 2. Enabling tools and prerequisites

- `buy_sensor` needs cash and owner hours; a field-scoped device needs an existing field id.
- `subscribe` needs cash and owner hours; no prerequisite domain.
- `manage_consultation` `request` requires specialist id, topic and a ≥12-character brief (`CONDITIONAL_REQUIRED_TOOL_ARGS` in the registry plus `MIN_BRIEF_CHARS` in the engine).

### 3. Execution and engine mutation

`buy_sensor`:
- validates id/quantity/field/cash/hours/duplicate/cap in that order before any write;
- builds `InstalledSensor` rows with ids `SEN-<sensor>-<year>-<day>-<seq>` and writes both the engine seam `extendedSystems.infoNetwork.sensors` and the public mirror `state.sensors` through `toSensorState`.

`subscribe`:
- prunes expired records, refuses a duplicate, caps at the catalog length, charges cash/hours, then writes `infoNetwork.subscriptionRecords` and the `subscriptions` id list.

`manage_consultation request`:
- `requestConsultation` charges the specialist fee and books a reply day via `addInfoDays`; `advanceConsultationNight` resolves replies on the `consult.reliability` stream into bounded suggestions with confidence. The Night resolver is part of the standard Night pass chain (`lat.md/information-programs.md`), source-verified at the module level.

### 4. Persistence and invariants

- `assertSubscriptions` bounds records to catalog ids, unique records, non-negative cost, a 0..1 noise multiplier and dated expiry/lag reductions (`src/farmbench/engine/state/invariants-community.ts`).
- Installed sensors are bounded by the sensing invariant; active-only caps mean a retired season cannot lock the next.

### 5. Observation

`get_sensors` reports active vs expired, the catalogue, and per-sensor residual ids; `get_subscriptions` reports the combined catalog multiplier with an explicit note that it is not per-source, plus per-source multipliers from `adviceSubscriptionMultiplier`. `get_advice` and `get_value_of_information` publish coverage, expiry, cost, lag and enabling tools.

### 6. Ledger and NAV

Every purchase posts a balanced entry (`equipment` for sensors, `professional_fees` for subscriptions/consultations) and cash is re-derived from the ledger (`payCash`). Active sensors are priced into NAV at catalog cost until lifetime expiry (`scoring.ts#sensorCapitalCents`). Nothing mints NAV.

### 7. Effectiveness and economics

The noise multipliers are consumed by:
- `scout_field` (noisy pest/quality reads), `scout_field_visit` (noisy scouting record), `run_strip_trial` (plot error), `order_imagery` (imagery noise), `get_advice` (advice noise and error band, forecast interval tightening);
- one bounded settlement channel: a delivered *price* advice signal can move a `sell_spot` quote by at most ±1% (`ADVICE_SALE_PRICE_CAP_BPS = 100`, `market-advice.ts#adviceSalePriceMultiplier`), and imagery can write per-zone VRI factors that change delivered water.

There is no info/sensor lens in `COUNTERFACTUAL_LENSES` (120 published lenses). The v6 persona set does declare one `v6-paid-weather-service-farmer` lane, but the committed reference artifact holds only the 120 non-v6 entries, so no result is in evidence here. `get_value_of_information` is descriptive only. So the claim "information spending pays" is unsupported by committed evidence. This is PAF-07.

### 8. Repeatability

Subscriptions last exactly one year (inclusive expiry), so a second cycle inside a 365-day run has no remaining season; sensors last 1,460–3,650 days and can be replaced only after expiry. There is no path to run two full information cycles inside one scored year, which is part of why the economics stay unevidenced.

## Issues

- **PAF-07** (Medium): information fidelity is mostly advisory and has no committed profitability evidence.
- **PAF-08** (Medium): scouting sensor-kind resolution differs between the free walk (always pest) and the paid visit (focus-specific, moisture list omits `field_sensor`).
- **PAF-10** (Low): `buy_sensor` reports the caller `fieldId` for farm-wide devices.
- **PAF-12** (Low): `scout_wildlife` ignores sensor/subscription fidelity.
