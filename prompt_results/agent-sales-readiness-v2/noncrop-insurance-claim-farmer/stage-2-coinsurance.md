# Stage 2 - Coinsurance: the 80% requirement and the haircut

Lens question: *does a bin at half the 80% requirement recover only the documented fraction via `coinsurancePenaltyFactor`?*

## What the docs say

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: "Non-crop cover is punitive when underinsured: `coinsurancePenaltyFactor` pays `sumInsured / (replacement × 0.8)`, so a bin carried at 50% of the 80% requirement recovers 62.5%."
- `lat.md/information-programs.md#Insurance`: non-crop cover prices risk against history and pays through `coinsurancePayoutCents` and `claimPayoutCents`.

## The live code path

- `src/farmbench/engine/non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT` = `0.8` (58).
- `#coinsurancePenaltyFactor(sumInsuredCents, replacementValueCents, requiredPct)` (65-78) = `min(1, max(0, sumInsured / (replacement * 0.8)))`.
- `#coinsurancePayoutCents(lossCents, carriedCents, requiredCents, maxRecoveryCents)` (32-54) = `round(loss * min(1, carried / required))` capped by `maxRecovery`.
- `#deductiblePayoutCents` (81-95) then subtracts the deductible.
- Live claim: `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (1439-1680) calls `claimPayoutCents` (`non-crop-insurance.ts` 118-149) with `requiredCents: nonCropRequiredCents(...)` (1577-1586). `nonCropRequiredCents` (607-623) uses `80% of the insured asset's book value` when the evidence is peril-backed, else the persisted requirement.

## What works

- The haircut is proportional and live: a 50,000,000c loss with 40,000,000c carried and an 80,000,000c requirement pays **25,000,000c** (fixed-input probe), i.e. exactly the 50% coinsurance share.
- The requirement is derived from the **real asset** at claim time for incident/event evidence (`nonCropRequiredCents` -> `nonCropAssetValueCents` -> `insuredAssetValueCents` 570-591), not from the caller.
- Recovery cannot exceed the carried or insured amount: `maxRecoveryCents = min(carriedCents, sumInsuredCents)` (`claimPayoutCents` 138-141).
- The deductible is applied after coinsurance and floored at zero.

## What is broken or missing

**M - the named authority `coinsurancePenaltyFactor` is dead in production.**
Its only references outside its own module are the public barrels (`public/engine.ts`, `public/engine-production.ts`) and `api-manifest.json`; no tool or Night pass calls it. The live haircut runs through `coinsurancePayoutCents` inside `claimPayoutCents`. The two agree numerically only when `requiredCents === replacement * 0.8`, which the live path does supply - but an audit that inspects `coinsurancePenaltyFactor` is inspecting an unwired helper.

**L - the documented 62.5% is wrong under the literal wording.**
Fixed-input probe: `coinsurancePenaltyFactor(40_000_000, 100_000_000)` = **0.5** (carried at 40% of replacement = half of the 80% requirement). 0.625 is reached only at `coinsurancePenaltyFactor(50_000_000, 100_000_000)`, i.e. carried at 50% of *replacement*, not 50% of the *requirement*. Either the doc or the comment ("A bin carried at 50% of an 80% requirement recovers 50/80 = 62.5%") states the wrong case.

**L - `nonCropPolicyStatus` crashes at zero replacement.**
It calls `coinsurancePenaltyFactor` unguarded (902-906) while guarding `coinsurancePct` with `replacement > 0 ? ... : 0` (901). Probed: `nonCropPolicyStatus({replacementValueCents: 0, ...})` throws `RangeError: replacement value must be finite and positive`. It is dead today, but it is the obvious helper to wire into status.

**M - under-insurance is invisible before a loss.**
`get_non_crop_insurance` resolves the loss first; with no incident/event it returns `NO_LOSS_RECORD` (`insurance.ts` 1137-1147) and never publishes the premium or the coinsurance share. `get_insurance_status` publishes the persisted `requiredCents` (= 80% of sum insured), so the agent cannot see the haircut it will face until after the loss. There is no pre-loss "coverage share against asset value" read anywhere.

**M - the persisted requirement is self-referential.**
`enroll_non_crop_policy` stores `requiredCents = sumInsured * 0.8` (`insurance.ts` 1361). If the asset value is unavailable at claim time (e.g. the asset was sold), `nonCropRequiredCents` falls back to that number, which makes a deeply under-insured policy look fully covered. Probed in stage 4: a claim after `sell_machine` paid in full.

## Fixes

- Make `coinsurancePenaltyFactor` the single source used by both `coinsurancePayoutCents` (derive `requiredCents = replacement * requiredPct` inside one helper) and `nonCropPolicyStatus`; or delete it and re-document the live helper.
- Correct the 62.5% prose (or change the example to "carried at 50% of replacement").
- Guard `replacementValueCents <= 0` in `nonCropPolicyStatus`.
- Publish `coinsurancePct`/`penaltyFactor` in `get_insurance_status` from the real asset value, and let `get_non_crop_insurance` answer premium/coinsurance even with no loss record.
- Stop persisting a self-derived `requiredCents`; recompute from asset state, and refuse a claim (or fall back to zero carried) when the asset no longer exists.
