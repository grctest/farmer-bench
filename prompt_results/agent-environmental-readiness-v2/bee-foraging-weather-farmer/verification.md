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

- Design docs: `README.md`, `lat.md/weather.md`,
  `lat.md/livestock.md#Apiary`, `lat.md/catalog-domains.md`,
  `lat.md/precision-agronomy.md`.
- Source: `engine/bees.ts`, `engine/apiary-quality.ts`,
  `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`,
  `engine/crop-completion-harvest.ts`, `engine/observe-views.ts`,
  `engine/observe-alerts.ts`, `engine/calibrated-livestock.ts`,
  `engine/bees-winter-storage.ts`, `core/calendar.ts`,
  `tools/livestock/registry-livestock-bees-actions.ts`,
  `tools/livestock/registry-apiary-harvest.ts`,
  `runner/lifecycle-drivers-environmental.ts`.

## Limits

- No fixed-seed season was executed, so the profit stage is a mechanics
  argument from source, not a measured P&L.
- Line numbers are current at audit time; symbols are named so the evidence
  survives later edits.
