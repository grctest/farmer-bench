# Stage 5 — Pollinators and storage

The agent files beekeeper notices and stores chemistry within expiry so efficacy holds.

## Intended behavior

`lat.md/compliance-trade#Sprayer hygiene and changeover` and `lat.md/crops#Interventions` describe pollinator notices gating bloom sprays and storage efficacy decaying toward a floor.

## What works now (source-verified)

- `notifyPollinators` writes a notice row and `storageEfficacyFactor` decays to a floor with an alert; both are reachable through `manage_sprayer` (v3 probe-confirmed).
- `PRODUCT_MODE` now covers all catalog SKUs including blight fungicide (F-09 FIXED).

## What is broken or missing now

- **F-03 (High, still-open):** `storageEfficacyFactor` is consumed only in the `status` tool response (`src/farmbench/tools/registry/sprayer-hygiene.ts:202`); the notice row has no reader in `applySprayLabelChecks` or settlement. Neither changes a spray outcome, so the persona's notice/expiry discipline is cosmetic.

## Exact fixes

1. Require a current-year notice for bloom sprays in `applySprayLabelChecks` and credit it in `applySprayDriftComplaints`.
2. Multiply settlement `baseEfficacy` by `storageEfficacyFactor`, logging a violation on an override.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
