# Stage 3 — Acceptance helper

The suspected dead seam — "advertised `processorDeliveryAcceptance` with no live caller" — is closed in the current tree. The helper now binds `send_to_processing` and its weight bands come from catalog/animal state rather than caller input.

## What works

- `processorDeliveryAcceptance` is defined at `src/farmbench/engine/livestock-processing.ts:535-570`: it rejects quarantine, withdrawal, welfare below `DELIVERY_WELFARE_FLOOR` (`:124,541-545`), under/over-weight (`:546-548`) and a past slot day (`:549-554`), and returns a `priceMultiplier` from one canonical welfare curve minus a bounded weight penalty (`:556-569`).
- Its single production caller is `send_to_processing` at `src/farmbench/tools/registry/markets.ts:1084-1096`. A `false` result returns `DELIVERY_REJECTED` with reasons, welfare score and average weight (`:1097-1111`).
- Weight bounds are state/catalog-derived: `animalSpec.min_weight_kg ?? catalogWeight*0.6` and `max_weight_kg ?? catalogWeight*1.4` (`markets.ts:1074-1092`), so a caller cannot disable the weight gate by omitting bounds (v1 F-10 fixed).
- The acceptance `priceMultiplier` feeds `welfareAdjustedPayoutCents` (`:1112-1116`), i.e. acceptance changes real receivable value, not just a notice.

## What is broken or missing for an AI agent

- The handler passes no `quarantined`/`withdrawalActive` flags into `processorDeliveryAcceptance`; those conditions are checked separately by `livestockSaleGate` (`:947-979`). The helper's own rejection reasons for those two cases are therefore dead on this path, so two gates must agree and can drift.
- `quarantine` and withdrawal are evaluated before acceptance, so an agent seeing `DELIVERY_REJECTED` reasons never sees a combined picture of all failures.
- No acceptance quote is exposed pre-sale (stage 1); the agent only learns the multiplier after the call succeeds.

## How to fix

- Pass `quarantined: herd.disease?.quarantined === true` and `withdrawalActive: !eligibility.allowed` into the acceptance call, or delete those branches from the helper so one owner handles each gate.
- Publish a pre-sale quote carrying the same helper's result.

## Evidence

- `src/farmbench/engine/livestock-processing.ts:124,535-570`; `src/farmbench/tools/registry/markets.ts:947-979,1074-1116`; `tests/unit/engine/livestock-depth-e.test.ts:396-405`; `tests/unit/w2-processing.test.ts:194-203`. [[lat.md/livestock-systems#Welfare and husbandry]]
- Probe availability: `--seed 1` blocked by EIO; the live caller chain is source-verified.
