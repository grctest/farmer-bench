# Stage 6 — Residue test

Check: Invoke `residueTestOutcome` through the public livestock sale surface; does a failure reject or reprice the lot?

## What works

The public tool is `run_residue_test` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:54-56,142`), calling `residueTestOutcome` (`food-safety.ts:132`). The `sell_product` tool (`src/farmbench/tools/registry/markets.ts:654`) computes residue outcomes before `sellLivestockProduct` (`:758-777`) and persists them with `withPersistedResidueResults` (`:770`). A failed result blocks the lot (`food-safety.ts:484-488`) and books credit/write-down through scoring (`scoring.ts:324-328`). [[lat.md/compliance-trade#Food safety]]

## What is broken or missing for an AI agent

Failure is a hold/fine/NAV write-down, not a lower unit price on an accepted lot. Caller-supplied residue fields are ignored and echoed as `ignoredArgs` (`registry-livestock-sales.ts:365-380`).

## How to fix

State explicitly that a failed residue test rejects the lot and posts a fine rather than repricing it; expose the fine amount in the sale response.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
