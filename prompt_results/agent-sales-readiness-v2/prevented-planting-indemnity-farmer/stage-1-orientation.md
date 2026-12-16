# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/insurance.ts#get_insurance_status` (via `observe.ts`), `#insuranceToolEntries`, `src/farmbench/engine/insurance-engine.ts#RMA_CROP_PROFILES`.

## What works

Insurance status is readable through the observation/status tools: active crop policies with crop, coverage level, APH, projected price, premium and deadlines. The RMA profile publishes the coverage ladder, premium per acre and final-planting day, and the prevented-planting factor per crop, so the agent can see the guarantee, the premium split and the filing deadline before acting.

## What is broken

The status does not show the remaining prevented-planting acre pool per crop-year (the `pp_claimed` / `pp_policy` markers) before filing, so a duplicate filing is only discovered at settlement.

## Fix

Publish consumed and remaining PP acres per crop and policy on the insurance status read.
