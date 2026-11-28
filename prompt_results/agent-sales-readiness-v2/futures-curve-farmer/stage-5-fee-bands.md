# Stage 5 — Fee bands — futures-curve farmer

**Status: GAP — no expiry-aware futures fee exists.**

## What works
- `CONTRACT_FEE_BANDS` (`engine/calibrated-finance.ts:37-45`) publishes HTA lock/roll/shortfall, basis lock, minimum-price premium/service and deferred-pay storage bands with calibrated cents/bu values. Probe confirms those keys. (**source-verified** + **runtime-probed**)
- These bands reach cash through `sign_forward_contract`, `roll_forward_contract` and related contract handlers. (**source-verified**)

## Broken / missing
- The band table explicitly states "Exchange-traded options and futures are out of scope" (`calibrated-finance.ts:33-34`), so no expiry-aware futures fee posts to cash. A carry trade's only spread is the quote/mark difference, not a fee leg. (**source-verified**)

## Fix
- Either add a published `futuresRollFee` band with a single balanced posting, or make the out-of-scope boundary explicit in the persona documentation so the curve lens does not promise a fee leg.

## Evidence
- `engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` (consumer chain in forward-family tools), comment at `:31-35`; `tools/registry/advanced-systems.ts#rollForwardContractTool` (forward roll, not futures).
