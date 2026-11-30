# Findings and fixes

Fresh source-only analysis of weather compounding and seasonal legacy. Prior reports treated as historical leads.

## 10-F1 — Compounding is emergent; no explicit weakened-state amplifier exists

Severity: Medium

Exact file/symbol: `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule`

Caller chain and gap: Compound campaigns schedule sequential steps (derecho then flood, hail then wind then replant) and each step settles against already-weakened state, but no explicit weakened-state multiplier was verified: the extra loss comes only from each function reading lower health, not from a compounding factor. Severe sequences may therefore under-price compounding.

Ledger/NAV effect: Yield and quality loss still post, but the snowball excess over two independent hazards is implicit rather than guaranteed.

Fix: Document the emergent-compounding position with a worked two-step example, or add a bounded weakened-state factor consumed by hailDamageForField and related settlers with integer settlement.

Positive regression: Run heat then flood on one field versus each alone; combined loss is shown to exceed the sum with the factor traced to a symbol.

Negative regression: Run a single mild step; no amplifier fires and settlement matches the single-hazard baseline.

## 10-F2 — Forecast misuse relies on advisory typing, not a verified mutation guard

Severity: Low

Exact file/symbol: `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`

Caller chain and gap: Forecast outputs carry confidence intervals and advisory labeling, and settlement paths read dailyWeather rather than forecast values, but no central assertion that forecast outputs cannot enter a mutation path was verified; the guarantee is conventional (separate read paths) rather than enforced.

Ledger/NAV effect: No mis-settlement observed in traced paths; risk is future wiring error.

Fix: Add a documented invariant or assertion that forecast-typed values never flow into postLedgerEntry-adjacent mutations, with a regression probe reading forecast then settling.

Positive regression: Read forecast then settle the day; settlement matches executed weather, not the provisional forecast.

Negative regression: Attempt to settle directly from a forecast value; the path is rejected or ignored.

## Resolved since prior audit

### F10-04 (prior) Dual frost-gate definitions risk drift — resolved

Resolved. src/farmbench/engine/weather.ts#assertFrostHarvestGateParity pins parity between the canonical frostHarvestGate and the field-level frostHarvestGateForField delegate in water-operations.ts; any fork fails loudly instead of drifting silently.

### F10-02 (prior) Sub-field swath fidelity is realism-gated — resolved

Resolved as far as source wiring allows. src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay resolves day swaths on the spatial grid, consumed by grid-tick settlement and hailDamageForField; hailSwathIntensity differentiates hit versus spared fields. Residual realism-gating is a scope caveat, not an open defect.

### Compaction advisory versus carryover split — resolved

Resolved. src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_CARRYOVER_ID with DEEP_COMPACTION_ENABLING_TOOL drives persisted deepCompactionCarryoverAlerts, while COMPACTION_PROJECTION_ID stays advisory-only and is excluded from settlement.

## Verified as current (not findings)

- Seed/day-keyed deterministic weather — `src/farmbench/engine/weather.ts#dailyWeather`

- Compound campaign scheduling — `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule`

- Field weather plus soil settlement — `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`

- Frost gate parity assertion — `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`

- Swath geometry on spatial grid — `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`

- Tile blowout and pipe-burst records — `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`

- Pest and rotation legacy — `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`

- Perennial block yield history — `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`

- Advisory-only forecast intervals — `src/farmbench/engine/weather.ts#forecastIntervalCoverage`

- Work-window trafficability gate — `src/farmbench/engine/work-windows.ts#workWindowGate`
