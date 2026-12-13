# Verification

## Constraints followed

- Workspace: `/workspace/farmer-bench` only.
- No permission request; safe defaults chosen autonomously.
- No full test suite or check chain was run. No app, dispatcher probe or live
  model provider was run. All runtime behavior is **not re-probed**.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only
  this target folder was written.
- The earlier run in this folder was read for context and replaced; every
  carried finding was re-checked against current source.

## Evidence classes

- **source-verified** - read directly in the current tree at the cited
  file/symbol (all findings in this audit).
- **runtime** - not used.

## What was read

- Design docs: `README.md`, `lat.md/land-water.md`,
  `lat.md/nutrient-herd-detail.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-catalog.md`.
- Source: `engine/livestock-reserves.ts`, `engine/water-operations.ts`,
  `engine/grazing.ts`, `engine/livestock-tick.ts`,
  `engine/livestock-tick-helpers.ts`, `engine/livestock.ts`,
  `engine/livestock-husbandry.ts`, `engine/observe.ts`,
  `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/scenario.ts`,
  `tools/registry/water-operations.ts`, `tools/registry/housing.ts`,
  `tools/registry/foundation.ts`, `tools/registry/field-work.ts`,
  `tools/livestock/registry-livestock.ts`, `tools/tool-codes.ts`,
  `runner/dispatcher.ts`, `engine/state/invariants-extra.ts`.

## Limits

- No fixed-seed season was executed, so the profit stage is a mechanics
  argument from source, not a measured P&L.
- Line numbers are current at audit time; symbols are named so the evidence
  survives later edits.
