# Stage 5 — Tillage and rotation

Tillage policy must change residue/erosion, and rotation diversity must affect weed pressure.

## Intended behavior

`lat.md/crops#Tillage strategy and field plans`, `lat.md/land-water#Crop history and rotation` describe tillage settlement and rotation effects.

## What works now (source-verified)

- **WF-12 FIXED (intact):** `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES/#tillagePolicyFor/#tillagePolicySettlement` and `src/farmbench/engine/crop-operations.ts:991-1055` change residue/erosion; no-till refuses a till pass.

## What is broken or missing now

- **WF-07:** `rotationDiversityIndex`, `legumeNCreditForCrop`, `projectWeedSeedbank` remain caller-free; only the 0.04-weighted `rotationWeedPressure` reaches settlement, and `check_rotation` is grazing-only.
- **WF-10:** field budgets use only caller-assumed costs.

## Exact fixes

1. Wire rotation helpers at rollover/settlement, expose a crop-rotation read, and populate budgets from published economics.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
