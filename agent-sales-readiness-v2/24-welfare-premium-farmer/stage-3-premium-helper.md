# Stage 3 — Premium helper

The agent needs `welfarePremiumMultiplier` to raise cash above 65. **Works:** the helper is live in two sale handlers and its multiplier is multiplied into catalog-derived revenue that is posted to cash or receivables. The only residual is a set of published aliases with no callers.

## What works

- `welfarePremiumMultiplier(score)` (`src/farmbench/engine/livestock-welfare.ts:65-81`) returns 1.0 at exactly 65, up to 1.08 at 100 (`WELFARE_MAX_PREMIUM = 0.08` at `:24`), and 0.90–0.999 below 50.
- Two production callers: `src/farmbench/tools/livestock/registry-livestock-sales.ts:571-572` (weighted herd score at `:557-570`, applied at `:704-710`) and `src/farmbench/tools/registry/markets.ts:1112-1115` (via `deliveryAcceptance.priceMultiplier`, which calls the same helper at `src/farmbench/engine/livestock-processing.ts:568`).
- The sale result echoes `welfareScore` and `welfareMultiplier` (`registry-livestock-sales.ts:933`), so the agent can verify the applied band after selling. [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- **F-02:** `farmMeetsWelfareStandard`, `welfareIndex` and `livestockWelfare` (`livestock-welfare.ts:240-242,259,261`) have no callers, though [[lat.md/livestock-systems#Welfare and husbandry]] describes `welfareIndex` as the aggregate that gates the premium. A doc-driven agent may expect a farm-wide gate that does not exist.
- **F-05:** auction/cull outlets (`src/farmbench/tools/livestock/registry-livestock.ts`, `registry-livestock-depth.ts`) do not call the multiplier, so the same herd can earn a premium in one channel and none in another.
- The helper takes a plain score; no public tool returns "what score do I need for a given price uplift", so the 65/100 band is not decision-facing (F-03).

## How to fix

1. Wire `farmMeetsWelfareStandard` into both sale handlers or delete it and the aliases, correcting the lat.md description to name `herdWelfare`/`farmWelfare`. [[lat.md/livestock-systems#Welfare and husbandry]]
2. Apply the same multiplier on auction/cull paths (F-05) and echo it in those results.
3. Add the 65/50 bands and projected uplift to `Observation.welfare` so the agent can plan. [[lat.md/tools#Observations]]

## Evidence

`src/farmbench/engine/livestock-welfare.ts:18-24,65-81,240-242,259-261`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:557-572,704-710,933`; `src/farmbench/tools/registry/markets.ts:1112-1115`; `src/farmbench/engine/livestock-processing.ts:566-570`. Probe unavailable (shared-mount EIO).
