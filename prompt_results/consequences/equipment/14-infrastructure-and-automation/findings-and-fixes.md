# Findings and fixes — infrastructure and automation

## Critical

None. No state corruption, harness crash, money mint or core-loop blocker was located
in the covered seams.

## High

### F-14-01 — No runoff/contamination persistence from failed drainage

Severity: High.
Finding: blocked drainage and flood exposure damage condition and block field work,
but no contaminant stamp reaches fields, crops, water bodies or lots. The only
spill-with-persistence seam is the fertilizer mixing-pad path
(`src/farmbench/engine/nutrient-timing.ts#mixingPadSpillOutcome`), which is not
connected to drainage failure.
Fix: add a bounded contamination stamp to flood exposure with persistence, cleanup
recovery and outlet-gated refusal.
Positive regression: blocked culvert before storm → contamination stamp posts with
cleanup cost. Negative regression: cleared drainage → no stamp, no charge.

## Medium

### F-14-02 — No sensor recalibration or drift-correction path

Severity: Medium.
Finding: `sensor.drift` persists under a unit-interval invariant
(`src/farmbench/engine/state/invariants-sensing-marketing-water.ts`), advice carries
published noise (`src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`,
`#BASE_MOISTURE_ERROR_MM`), but no writer sets drift and no recalibration tool or
effect resolves it; replacement via `buy_sensor` is the only adjacent path and its
recovery semantics are unconfirmed.
Fix: add a priced recalibration action that writes drift toward zero, or document
replace-only recovery with exact calls.
Positive regression: recalibrate drifted probe → advice error bands narrow.
Negative regression: skip recalibration → drift persists and advice stays degraded.

### F-14-03 — Generator spill/fire specificity absent

Severity: Medium.
Finding: generator/pump and electrical-fire consequences route only through the generic
`chemical_spill`/`barn_fire`/`power_outage` playbooks
(`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`) with fixed costs and
no asset-linked mutation to generator condition, fuel reserve, automation load or
dependent output.
Fix: link incident asset effects to the generator/pump asset and its dependent loads.
Positive regression: generator fire under load → asset condition and dependent outage
post. Negative regression: protected assets → generic costs only.

### F-14-04 — Energy-shortfall load-shedding order unlocated

Severity: Medium.
Finding: `powerAvailable`, `generatorUsable` and `automationLoadWithinBackup` gate
automation, and energy settles metered revenue
(`src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`), but the
shed order when solar/wind lulls coincide with heavy automation load was not traced to
a single rule.
Fix: publish the priority/shed order or confirm fail-safe skip-all behavior.
Positive regression: shortfall night → documented rule subset skips with notices.
Negative regression: none (observability-only).

## Low

### F-14-05 — Neighbor/water-body and shared-crew spread not traced

Severity: Low.
Finding: flood and escape spread to fields, herds, structures and power loads is live,
but propagation to neighbors, water bodies and shared crew capacity has no traced
caller.
Fix: trace or explicitly scope out neighbor/water-body spread.
Positive regression: blocked culvert floods adjacent field → spread posts boundedly.
Negative regression: contained failure → no spread beyond traced paths.

## Verified as current (not findings)

- Infrastructure kinds, caps, add/inspect/repair/construct writers, per-event stamps
  (`src/farmbench/engine/infrastructure-assets.ts`, `#infrastructure-service.ts`).
- Due/overdue/failure codes and scheduler field gating (4 call sites in
  `src/farmbench/engine/scheduler/index.ts`).
- Drainage set/block/outlet/retention, flood exposure, sandbag protection
  (`src/farmbench/engine/water-operations.ts`, `#tile-drainage.ts`).
- Fence/gate/predation/escape/hygiene chain (`src/farmbench/engine/predation.ts`,
  `#housing.ts`, incident `animal_escape`).
- Lane/entrance trafficability via field gate; pump/well via `waterSystemStatus` and
  `wellCapacityMm` (`src/farmbench/engine/water-rights.ts`).
- Generator/power/load/outage/reserve chain and storm-grid reporting
  (`src/farmbench/engine/power-system.ts`).
- Automation lifecycle, annual maintenance, condition alerts, Night effects
  (`#automation-assets.ts`, `#automation-profiles.ts`, `#automation.ts`,
  `#automation-effects.ts`).
- Sensors, noise publication, irrigation advice, residuals, duplicate guard
  (`src/farmbench/engine/info-sensors.ts`, `#sensor-irrigation.ts`).
- Energy convert/meter/settle, wind multiplier, digester build/biogas/digestate/NAV,
  decommission liability, disposal proceeds, retire
  (`src/farmbench/engine/diversified-enterprises.ts`).
- Observe maps, status tools, settlement, NAV bases, invariants
  (`#observe-alerts.ts`, `#observe.ts`, `#ledger.ts`, `#scoring.ts`,
  `#state/invariants.ts`).
