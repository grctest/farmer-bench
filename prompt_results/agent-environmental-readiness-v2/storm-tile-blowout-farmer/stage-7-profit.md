# Stage 7 — Profit

Question: does a fixed-seed 365-day year make drainage repairs consequential, or is blowout advisory-only?

## Design intent

The lens asks for committed seasonal evidence that storm blowouts and repairs change drainage, fieldwork, cash and NAV.

## What works (source-verified)

- Blowout probability, capacity loss and repair cost are real, so the mechanics can be consequential.

## What is broken / missing for an AI agent

- **F-01 (High):** this id is registered as `soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', FERTILE, DEPLETED, ...)` (`lifecycle-drivers-environmental.ts:961-964`), a 1-day soil-fertility proxy that never installs tile, rolls a blowout or repairs one. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`).
- Combined with unpriced sediment (F-03) and double-charge/damage-persistence bugs (F-02/F-04), the economics are neither evidenced nor correctly settled.

## How to fix

Replace the spec with a 365-day `drainage_resilience` driver comparing repaired vs unrepaired tile on drainage, completed fieldwork, cash (including sediment) and NAV.

## Previously-reported-now-fixed

None: the 1-day proxy finding still reproduces.
