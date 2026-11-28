# Stage 3 — Work windows

Question: do fit conditions gate the available work window?

## Design intent

`lat.md/weather.md#Work windows` consolidates smoke, lightning and field fitness into one assessment.

## What works (source-verified)

- `work-windows.ts#assessWorkWindow` (`:122-175`) returns `open`/`marginal`/`closed` with canonical codes and enabling tools; `outdoor` closes on `TRAFFICABILITY` with `install_tile` as the enabling tool.

## What is broken / missing for an AI agent

- **F-03:** spray and harvest reuse `sprayAssessment`, which derives only from lightning/smoke (`:136-153`). A saturated field still reports spray/harvest `open`, so the work window understates blocked operations.

## How to fix

Apply the trafficability verdict to spray, harvest and outdoor, and publish the specific blocked field ids.
