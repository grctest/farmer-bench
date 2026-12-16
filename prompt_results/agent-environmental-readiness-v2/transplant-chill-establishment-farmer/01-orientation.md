# Stage 1 — Orientation

Question: does the batch readout expose readiness, night temperature and the planting window before hand-off?

## What works

- **source-verified** the nursery batch record carries `readyYearIndex`/`readyDay`,
  `readyThroughYearIndex`/`readyThroughDay`, health and crop id, and `manage_greenhouse`
  status lists batches with their readiness window; `useTransplantBatch` refuses early
  (`TRANSPLANT_NOT_READY`) and late (`TRANSPLANT_EXPIRED`) with enabling tools.
- **source-verified** `TransplantEstablishmentPreview` publishes the batch health, the seeded night-cold factor and the night minimum it was read from, so the agent can compare before hand-off.
- **source-verified** `TRANSPLANT_CROPS` publishes the per-crop establishment bonus.

## Gaps

- The preview names the factor but not the resulting yield/grade effect, and it does not compare against a warmer day.
- The night minimum is the regional weather, not the field's microclimate, so a frost pocket is not warned about.

## Fix

- `src/farmbench/engine/transplants.ts#transplantEstablishmentPreview`: add `expectedBonusPct` and `bestBonusPct` (at a warm night) plus the field frost-pocket offset.
