# Verification record: crop insurance evidence → indemnity

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/engine/insurance-engine.ts` (`cropPolicyActiveFor` `:36`; `indemnityCents` `:361`; `indemnityCentsFromPolicy` `:371`; `preventedPlantingDedupeKey` `:533`; `preventedPlantingPaidKey` `:555`; `settleDuePreventedPlanting` `:649`; `claimDocumentsFiledForCrop` `:1044`; `reportCropLossNotice` `:1063`; `cropClaimReadiness` `:1128`)
- `src/farmbench/engine/finance/insurance-night.ts` (`insuranceSettlementNight` `:140-359`)
- `src/farmbench/tools/registry/insurance.ts`, `src/farmbench/tools/registry/observe.ts` (by registry entry)

## Limits

- No 365-day run proves repeatability or economics.
- The PP/crop-loss interaction was derived from source arithmetic, not exercised.
