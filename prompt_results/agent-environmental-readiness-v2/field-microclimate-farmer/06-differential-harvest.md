# Stage 6 — Differential harvest

Can the agent sequence fields differently and see yield and moisture settle accordingly?

## What works

- Harvest is booked through work orders with per-field ids (`src/farmbench/tools/registry-work-order-harvest.ts`), so an agent can order fields by drydown, frost risk or swath exposure.
- Moisture at completion is field-specific via the drydown override (`crop-completion-harvest.ts:515-534`) and the wet/rain overlay is derived from the seeded daily weather path (`:550-559`).
- Yield quality is field-specific through the agronomy/grid paths: field weather (elevation/pocket), hail damage (swath + multiplier), heat/frost kill, and per-field soil water.
- The frost gate returns `FROST_RISK` with `requiresOverride` and an enabling tool, so it is reachable and actionable (the M4 remediation is present at both harvest callers).

## What is broken or missing

- Sequencing by frost pocket is not actually rewarded: the frost gate uses regional `tMinC` (`registry-work-order-harvest.ts:535`, `:876`), so two fields under the same regional forecast get the same frost verdict regardless of pocket. The differential-harvest persona cannot exploit the microclimate edge at the gate.
- The `frostForecastMinC` variable is declared `let` and then tested `=== undefined` immediately (`:517-536`, `:855-877`), a dead condition that suggests a caller-supplied forecast was intended and then removed. No input path can supply it.
- Yield differences from cell-level thermal profile require `microclimateGridCouplingEnabled` (`grid-tick.ts:1240`); with defaults, two fields with different pockets may still converge in per-cell quality.

## Evidence

- `src/farmbench/tools/registry-work-order-harvest.ts:517`, `:535`, `:855`, `:876`
- `src/farmbench/engine/crop-completion-harvest.ts:515`
- `src/farmbench/engine/spatial/grid-tick.ts:1240`
