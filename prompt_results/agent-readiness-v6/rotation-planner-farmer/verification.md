# Verification

## Method

- Source-first audit of `/workspace/farmer-bench/src/farmbench` on
  2026-12-13, grounded in the non-test `lat.md/` sections named by the prompt,
  `README.md` and `CHANGELOG.md`.
- Claims are labelled **source-verified**, **committed-artifact**,
  **runtime-probed** or **historical**. This audit used source-verified only.
- Prior notes were leads: R-01, R-02 and R-05 were re-derived at current
  symbols.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon. No run
was made.

## What was checked

- Exposure/availability for `get_field_status`, `get_zone_detail`,
  `get_crop_guide`, `get_observation`, `plant_field`, `record_crop_plan`,
  `get_field_budget`, `set_tillage_system`, `record_farm_plan`.
- Every caller of `rotationAcceptance`, `rotationDiversityIndex`,
  `plantingRotationQuality`, `zonedRotationPenaltyFactor`,
  `rotationPenaltyForZone`, `withPlantingHistoryQuality`,
  `continuousCornFactorForHistory` and `harvestedYield`.
- History bounds, zone mirroring, plan revision/amendment, harvest settlement
  and sale/NAV plumbing.

## What was not done

- No dispatcher probe, app run, live model provider, full test suite or check
  chain (`RULES.md`), so no runtime success is claimed.
- No season was run, so profitability is not established.

## Environment

Workspace readable throughout; no EIO encountered on this target.
