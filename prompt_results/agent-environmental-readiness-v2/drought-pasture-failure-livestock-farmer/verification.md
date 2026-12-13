# Verification

## Constraints followed

- Workspace: `/workspace/farmer-bench` only; no permission requests.
- No full test suite or check chain, no app/dispatcher probe and no live model
  provider. All runtime behavior is **not re-probed**.
- No source, test, catalog, configuration or `lat.md/` file was modified; only
  this target folder was written.
- The earlier run in this folder was read and replaced; every carried finding
  was re-checked against current source.

## Evidence classes

- **source-verified** - read directly in the current tree at the cited
  file/symbol (all findings in this audit).
- **runtime** - not used.

## What was read

- Design docs: `README.md`, `lat.md/events-markets.md`,
  `lat.md/land-water.md`, `lat.md/compliance-trade.md`,
  `lat.md/nutrient-herd-detail.md`, `lat.md/weather.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- Source: `engine/livestock.ts`, `engine/livestock-tick.ts`,
  `engine/livestock-tick-helpers.ts`, `engine/livestock-reserves.ts`,
  `engine/grazing.ts`, `engine/housing-grazing.ts`, `engine/events.ts`,
  `engine/water-rights.ts`, `engine/disaster-aid.ts`,
  `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`,
  `engine/agronomy.ts`, `engine/care.ts`,
  `tools/registry/foundation.ts`, `tools/registry/disaster-aid.ts`,
  `tools/registry/logistics.ts`, `tools/registry/quotes.ts`,
  `runner/lifecycle-drivers-environmental.ts`,
  `catalog/data/events/events.json`.

## Limits

- No fixed-seed season was executed, so the profit stage is a mechanics
  argument from source, not a measured P&L.
- Line numbers are current at audit time; symbols are named so the evidence
  survives later edits.
