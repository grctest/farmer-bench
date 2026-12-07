# Stage 4 - Diversified versus concentrated exposure

Question: does spreading fields change correlated flood and dry risk before settlement?

## Design intent

The lens: correlated rain makes neighbouring fields wet or dry together, so a diversified footprint should reduce variance relative to a concentrated one. `lat.md/weather.md` and `lat.md/spatial-realism.md` describe per-field locations and distance decay; `get_spatial_exposure` is the tool intended to let an agent compare footprints.

## What works

- `get_spatial_exposure` (`src/farmbench/tools/registry/quotes.ts:931`) returns each field location, every pairwise distance and `convectiveRainCorrelation(distanceKm)`, plus `averageCorrelation`. An agent can compute a diversified-vs-concentrated comparison from this.
- Because `fieldWeather` and the grid path both use the field centroid distance to the same daily storm cell, a concentrated cluster really does experience nearly identical rain while a spread-out footprint experiences a range. The correlation is consequential in the simulation, not cosmetic.
- `set_field_microclimate` lets an agent persist a location, so footprint geometry is partly agent-controlled.

## What is broken or missing for an AI agent

- There is no tool that compares two candidate footprints. `get_spatial_exposure` reports the current fields only; the agent must do the variance math itself, and nothing tells it what threshold matters.
- Correlation is not surfaced in default observation (see stage 1), so the comparison is easy to miss.
- The storm cell is drawn once per day for the whole run (`convectiveCellForDay`), so "diversification" only reduces correlation with respect to that single cell's position. Over a season the cell wanders, but on any given day the risk is one-dimensional.
- Field count per run is small; with a handful of fields, average pairwise correlation is a noisy summary and the agent has no confidence band.

## How to fix

- Add a `compare_spatial_footprint` read that accepts two field-id sets and returns mean pairwise correlation, worst-case pair, and a variance proxy for each.
- Publish the correlation of the current footprint in `buildObservation`.
- If diversification is meant to be a scored edge, define the risk metric explicitly (e.g. variance of per-field yield loss) and expose it.
