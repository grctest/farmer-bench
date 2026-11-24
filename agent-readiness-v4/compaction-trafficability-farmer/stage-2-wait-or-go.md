# Stage 2 — Wait-or-go

Trafficability must gate fieldwork, and going anyway must cost something.

## Intended behavior

`lat.md/weather.md#Work windows` and the prompt describe a wait-or-go decision.

## What works now (source-verified)

- Plant/harvest creation refuses an untrafficable field unless `trafficOverride` is set (`src/farmbench/tools/registry-work-order-planting.ts:332-333`; `src/farmbench/tools/registry-work-order-harvest.ts:71-72`); the scheduler re-checks trafficability at dispatch (`src/farmbench/engine/scheduler/index.ts:525,678,991,1048`).
- **NEW since v3:** `trafficOverride` forces the pass with priced mud wear (`1.5x`) and fuel (`+0.1`) (`src/farmbench/engine/machinery.ts:60-62,87,109`); work-order tool descriptions advertise it (`src/farmbench/tools/registry/field-work.ts:168`).

## What is broken or missing now

- **CT-03:** the refusal payload omits `enablingTool`; spray orders have no trafficability gate.

## Exact fixes

1. Name `install_tile`/`manage_work_windows` in refusals; gate spray creation.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
