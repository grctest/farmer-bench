# Findings and fixes

Severity per shared contract. Every claim is **source-verified** unless marked.

## Resolved since prior audit

- **Prior F14-3 (automationLoadWithinBackup disagrees with powerAvailable, Low):
  RESOLVED.** `automationLoadWithinBackup` now returns `powerAvailable(state)`
  (`automation-assets.ts:296-298`).
- **Prior F14-4 (two implementations of automation load, Low): RESOLVED.**
  `automationLoadKw` now delegates to `installedAutomationLoadKw`
  (`automation-assets.ts:284-286`).
- **Prior F14-1 (predation risk does not consume fence/gate failure, High):
  STILL OPEN** as F1.
- **Prior F14-2 (Night predation prices pre-decay hygiene, Low): STILL OPEN**
  as F3.
- **Prior NEW-01 (event cap silently stops predation, Medium): STILL OPEN**
  as F2.

## Critical

None.

## High

### F1 - Predation risk does not consume fence/gate failure (prior F14-1)

- **Evidence:** source-verified.
- **Location:** `predationRisk` (`predation.ts:372-438`) reduces risk by
  controls, guardians, disposal method, carcass attractant and bedding hygiene
  only; it never reads `failedInfrastructureKinds` or the `perimeter_fence`
  structure. `farm-security.ts:91` is the only consumer of
  `infrastructureKindFactor` for theft deterrence; `perimeter_fence`
  (`scenario.ts:161`) still has no consumer.
- **Why it matters:** a broken fence/gate costs nothing in predation loss, so
  deferred enclosure maintenance has no economic consequence while the
  predation mechanic advertises protection.
- **Exact fix:** derive an enclosure service value from fence/gate assets (and
  the perimeter_fence structure) and multiply predation exposure by
  `1 + (1 - service) * weight` before the 0.2 cap; name the repair tool in the
  alert.
- **Positive regression:** healthy enclosure keeps the current low risk.
- **Negative regression:** failed fence raises nightly risk and never lowers it.

## Medium

### F2 - Predation silently stops forever at the event cap (prior NEW-01)

- **Evidence:** source-verified.
- **Location:** `MAX_PREDATION_EVENTS = 24` (`predation.ts:118`);
  `advancePredationNight` `continue`s when `current.events.length >=
  MAX_PREDATION_EVENTS` (`:922-924`); events are only appended and never pruned.
- **Why it matters:** after 24 lifetime events the herd can never suffer
  predation again, while `predationRiskView` still advertises risk. Upkeep loses
  its purpose silently.
- **Exact fix:** keep a bounded history without bounding the mechanic
  (`events.slice(-MAX_PREDATION_EVENTS)`), or publish `predationCapped` in the
  risk view and alert.
- **Positive regression:** a herd with 24 old events can still suffer one kill and the list stays at 24.
- **Negative regression:** risk view and Night draw always agree.

### F4 - Sensor-drift recovery names an unregistered tool

- **Evidence:** source-verified.
- **Location:** `SENSOR_RECALIBRATION_ENABLING_TOOL = 'recalibrate_sensor'`
  (`sensor-irrigation.ts:86`) is echoed in the `SENSOR_DRIFT_DUE` notice
  (`:142-145`); `recalibrateSensor` (`:286`) is only wrapped by
  `sensorRecalibrationAction` (`:371`), which has no tool caller; grep over
  `src/farmbench/tools` finds no `recalibrate_sensor` registration.
- **Why it matters:** the drift mechanic is one-way - the agent is told to use
  a tool that does not exist, so the priced recovery (3,500 cents) is
  unreachable and accuracy never recovers.
- **Exact fix:** register a `recalibrate_sensor` tool (or an action on
  `get_sensors`/`buy_sensor`) that calls `sensorRecalibrationAction(...).recalibrate`,
  or rename the hint to a registered tool.
- **Positive regression:** recalibrating a drifted sensor posts 3,500c once and restores accuracy.
- **Negative regression:** a healthy sensor refuses with no charge; a second call on the same day cannot double-charge.

## Low

### F3 - Night predation prices the pre-decay hygiene state (prior F14-2)

- **Evidence:** source-verified.
- **Location:** `predation.ts:920-925`: the decayed bedding/pest record is persisted via `withPredation`, but `predationRisk(seed, herd, clock, state)` is called with the original `herd` and `state`.
- **Why it matters:** one-night ordering lag between the persisted hygiene and the risk it prices.
- **Exact fix:** compute the risk from the updated herd/`next` state after the decay write.
- **Positive regression:** steady bedding risk unchanged.
- **Negative regression:** a night with a fresh 1.5-point drop is priced.

## Enhancement summary

| ID | Severity | Disposition |
|---|---|---|
| F1 | High | prior F14-1, still open |
| F2 | Medium | prior NEW-01, still open |
| F3 | Low | prior F14-2, still open |
| F4 | Medium | new - unregistered sensor recalibration tool |
