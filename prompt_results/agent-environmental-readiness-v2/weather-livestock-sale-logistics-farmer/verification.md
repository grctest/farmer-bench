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
  `lat.md/marketing-channels.md`, `lat.md/weather.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- Source: `engine/livestock-health.ts`, `engine/livestock-processing.ts`,
  `engine/livestock.ts`, `engine/market-system.ts`, `engine/scoring.ts`,
  `tools/livestock/registry-livestock-sales.ts`,
  `tools/livestock/lifecycle-verbs.ts`, `tools/registry/foundation.ts`,
  `tools/input-schema-fallbacks.ts`, `runner/lifecycle-drivers-environmental.ts`.

## Limits

- No fixed-seed season was executed, so the profit stage is a mechanics
  argument from source, not a measured P&L.
- Line numbers are current at audit time; symbols are named so the evidence
  survives later edits.
