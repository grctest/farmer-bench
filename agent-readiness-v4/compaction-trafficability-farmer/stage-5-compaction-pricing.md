# Stage 5 — Compaction pricing

Compaction uplift costs must change yield and operations.

## Intended behavior

`lat.md/enterprise-economics.md#Varieties and soil grading` describes compaction-uplift pricing.

## What works now (source-verified)

- **CT-01 FIXED (partial):** `compactionUplift` (`src/farmbench/engine/soil-grading.ts:93-119`) now receives stamped weight/pressure/lane from the effect or machine configure (`src/farmbench/engine/crop-completion.ts:685-713`); `field.compaction` is written (`:714-742`) and drives physical quality (`src/farmbench/engine/agronomy.ts:940-942`) and NAV (`src/farmbench/engine/scoring.ts:290-300`).
- `trafficLaneId` halves uplift (`soil-grading.ts:114-117`) and is now an expressible argument (`src/farmbench/tools/registry-work-order-planting.ts:703-729`).

## What is broken or missing now

- Wet-smear branch still fed static texture saturation (`crop-completion.ts:712,717`; `crop-operations.ts:1097,1100`).

## Exact fixes

1. Pass live water-filled pore space (the optional `compactionUplift` input) at both call sites.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
