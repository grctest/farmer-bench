# Audit: The stock-water-freezing farmer

## Verdict

**Partially ready.** Freeze fractions, drinkable shares, thirst/reserve settlement, trough heaters and frozen-paddock rotation refusal are real engine mechanics with priced public tools. The readiness gaps are in the agent-facing layer: freeze alerts only appear after the agent has already checked a herd, stock-water reads use raw (regime-blind) weather, rotation tools default `tMinC` to 10 °C (effectively disabling the frozen-water refusal), and the cited `thermalReserveForHerd` is a private function.

- **Lens:** hard freezes locking stock water, cutting drinkable share and blocking rotation; heaters and reserve planning rescuing the herd.
- **Method:** source-first. Root `README.md`, non-test `lat.md/` docs, then every cited symbol. **Runtime-probed: none** (`bun` unavailable); claims **source-verified**.
- **Scope:** stock-water resilience; crop irrigation, heat intake, ration formulation and marketing excluded.

## Stage documents

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works (regime-blind read) |
| 2. Freeze fraction | [stage-2-freeze-fraction.md](stage-2-freeze-fraction.md) | Works |
| 3. Water quality and reserves | [stage-3-water-quality-and-reserves.md](stage-3-water-quality-and-reserves.md) | Works |
| 4. Heated troughs | [stage-4-heated-troughs.md](stage-4-heated-troughs.md) | Works (dual seam) |
| 5. Rotation | [stage-5-rotation.md](stage-5-rotation.md) | **Broken by default** |
| 6. Alerts | [stage-6-alerts.md](stage-6-alerts.md) | Partial |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Unproven |

## Primary evidence

- Design: `lat.md/land-water#Water operations`, `lat.md/nutrient-herd-detail#Reserves and mortality`, `lat.md/weather#Daily weather`, `lat.md/tool-domains`, `lat.md/tool-catalog`.
- Engine: `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` (:100), `#reserveQualityReport` (:295); `src/farmbench/engine/water-operations.ts#checkStockWater` (:432), `#installTroughHeater` (:397), `#waterOpsAlerts` (:630); `src/farmbench/engine/grazing.ts#checkRotation` (:361), `#paddockWaterShare` (:401); `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (:182, **private**).
- Tools: `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (:29), `src/farmbench/tools/registry/housing.ts#move_herd`.

Full ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
