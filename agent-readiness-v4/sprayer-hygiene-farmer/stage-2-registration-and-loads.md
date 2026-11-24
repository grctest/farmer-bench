# Stage 2 — Registration and loads

The agent registers sprayers and loads products with mode-of-action classes.

## Intended behavior

`lat.md/compliance-trade#Sprayer hygiene and changeover` describes `manage_sprayer register` and `inventory` recording a machine and product class so changeover detection can reason about modes.

## What works now (source-verified)

- `PRODUCT_MODE` now includes `'fungicide-blight': 'fungicide'` (`src/farmbench/engine/sprayer-hygiene.ts:22`), closing F-09; every catalog SKU now has a decidable mode.
- `registerSprayer` and `inventoryPesticide` are real, bounded mutations; `manage_sprayer inventory` dispatches (v3 probe-confirmed).

## What is broken or missing now

- **F-08 residual:** machine ids are still accepted arbitrarily (not validated against `state.machinery.machines`), and `inventory` before `register` fails without an enabling hint.
- The catalog "label rate" note (1.5 L/ac) still conflicts with the `CROP_PROTECTION_LABELS` max (2.5 L/ac).

## Exact fixes

1. Validate the machine id against `state.machinery.machines` and return `NOT_FOUND` with `enablingTool`.
2. Reconcile the catalog rate note with the label table.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
