# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward proper lay-up and punish neglect?

## Design intent

The lens asks for committed seasonal evidence that lay-up decisions change condition, resale and NAV.

## What works (source-verified)

- Lay-up cost, protection and exposure loss are real mutations, so the mechanics can be consequential.

## What is broken / missing for an AI agent

- **F-01 (High):** `machineLens` (`lifecycle-drivers-environmental.ts:457-471`, id `:947-953`) is a 1-day `SOUND`/`WORN` proxy with no lay-up step. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`).
- Combined with the six-night exposure cap (F-04), neglect has bounded downside, weakening the economic signal even if a full-season driver were added.

## How to fix

Add a 365-day `winter_lay_up` driver comparing laid-up vs exposed fleets on condition, resale, 8,500-cent costs and NAV, after lifting the exposure cap.

## Previously-reported-now-fixed

None: the 1-day proxy finding still reproduces.
