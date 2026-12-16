# Findings and fixes — drought well capacity irrigation supply

Verdict **READY-WITH-GAPS**: severity→capacity→refusal is live; the energy side and paired evidence are missing.

## F1 [Medium] Drought never raises pumping energy per litre

- **Where:** `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` / `#irrigationEnergyKwh` (no drought term) vs. `#wellCapacityMm` (applies `1 − severity × 0.25`).
- **Why:** the same delivered litre costs the same in a drought, even though a lower water table means more lift; the prompt notes it.
- **Fix:** thread drought severity into the energy factor and publish it, sharing the factor authority with capacity.
- **Evidence:** source-verified.

## F2 [Medium] No paired drought/well lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the net cash effect is ambiguous (less pumping cost vs. lower yield), so it needs measurement.
- **Fix:** add `well_drought`/`well_normal` with an armed drought and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F3 [Low] Feasibility accepts caller drought severity

- **Where:** `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` (`input.droughtSeverity ?? 0`).
- **Why:** the tool passes the state-derived value, but any direct caller can pass 0; the water outlet override list already treats severity as non-caller truth.
- **Fix:** resolve it internally from state or brand the argument.
- **Evidence:** source-verified.

## F4 [Low] No per-pass energy estimate on the water readout

- **Where:** `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`.
- **Fix:** publish kWh and cents for a 1 mm pass alongside capacity.
- **Evidence:** source-verified.

## F5 [Low] Severity clamp hides compound magnitude

- **Where:** `droughtSeverityForState` (`clamp(..., 0, 1)`).
- **Fix:** document the cap and publish the event band and id.
- **Evidence:** source-verified.

## Verified working

- **source-verified** drought severity is derived from the active persisted event, not a label.
- **source-verified** `wellCapacityMm` applies the drought discount and a condition factor.
- **source-verified** feasibility refuses an over-capacity pass with a specific code, suggestion and enabling tool.
- **source-verified** the order-time gate passes state-derived severity.
- **source-verified** energy cost is settled per delivered litre from efficiency and rate.
