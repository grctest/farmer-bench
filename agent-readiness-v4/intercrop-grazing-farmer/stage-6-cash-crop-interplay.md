# Stage 6 — Cash-crop interplay

Establishment competition must be balanced against N credit and forage gains.

## Intended behavior

`lat.md/crops.md#Intercropping and polyculture` describes competition vs companion benefits.

## What works now (source-verified)

- `intercropFactor` applies a real competition multiplier during the cash crop and returns to 1 on termination (`src/farmbench/engine/agronomy.ts:866` region).
- The cereal-rye immobilization helper now feeds a recommendation when explicit cover context is supplied (`src/farmbench/engine/nutrient-recommendations.ts:526-532`).

## What is broken or missing now

- **IG-7:** the only production caller supplies `{previousCropId:'corn'}` with no cover context (`src/farmbench/tools/registry-work-orders.ts:612-614`), so late rye termination carries no N debit.

## Exact fixes

1. Pass `field.intercrop` (companion id + terminated day) into the fertilizer recommendation and add a settlement-side immobilization debit.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
