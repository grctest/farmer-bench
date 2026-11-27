# Stage 3 — Fee bands

The published calibrated bands must be the ones actually charged, and caller-supplied fee overrides must not underpay them. Current source closes the v1 bypass: out-of-band fees are ignored and reported; in-band overrides remain a documented, bounded choice.

## What works

- `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) publishes `htaRoll {3,5}` and `htaShortfallCancellation {10,15}` cents per bushel. `htaRollFeeCentsPerBu()` (`:67-72`) and `htaShortfallCancellationFeeCentsPerBu()` (`:75-80`) take the midpoints; `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU = htaRollFeeCentsPerBu()` (`src/farmbench/engine/marketing-contracts.ts:4`) and the cancel helper recomputes the published fee at `:1356-1358`. [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
- `contractRollOutcome` validates a caller `feeCentsPerUnit` against `CONTRACT_FEE_BANDS.htaRoll` (`marketing-contracts.ts:1289-1308`); an out-of-band value is ignored and `ignoredFeeOverride: true` plus `publishedFeeCentsPerUnit` are returned (`:1318-1319`). `contractCancelOutcome` does the band check with `bandLow`/`bandHigh` scaled by quantity (`:1355-1375`) and echoes the same two fields (`:1388-1389`).
- The registry tools forward the override but surface the helper's decision verbatim in `data` (`advanced-systems.ts:931-939,1011-1026` and `:1071-1079,1167-1171`), so the agent can see whether its override was ignored.
- `contractFeeBandMenu` (`marketing-contracts.ts:51-84`) exposes the bands through `get_negotiation_status` (`advanced-systems.ts:102`).

## What is broken or missing for an AI agent

- In-band caller fees are still honoured (`marketing-contracts.ts:1300-1305,1368-1372`). This is allowed by the published band contract, but an agent could systematically pay the band minimum (3¢ roll, 10¢ cancel) instead of the calibrated midpoint (4¢ / 12.5¢) and the result reports nooverride. There is no tool-level notice distinguishing "negotiated in-band" from "published default".
- The fee bands live in `calibrated-finance.ts` but the live helpers import them from two places (`marketing-contracts.ts:10-18`); a future duplicate constant would still compile. No invariant test ties the public `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` to `CONTRACT_FEE_BANDS` beyond `tests/unit/engine/calibrated-finance.test.ts:47,58-59`.

## How to fix

1. Always pass the engine default from the tool (`advanced-systems.ts:931,1071`) and accept an override only behind an explicit `negotiatedFee: true` flag, echoing both `publishedFeeCentsPerUnit` and `appliedFeeCentsPerUnit`.
2. Add an invariant test asserting `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU === midpoint(CONTRACT_FEE_BANDS.htaRoll)` and that a 10 bu roll debits at least the band midpoint unless explicitly negotiated. [[lat.md/validity#Validity#Calibration and performance]]

## Evidence

`calibrated-finance.ts:37-45,67-80`; `marketing-contracts.ts:4,10-18,1289-1321,1355-1391`; `advanced-systems.ts:931-939,1011-1026,1071-1079,1167-1171`; `tests/unit/engine/calibrated-finance.test.ts:12,26-27,47,58-59`. Source-verified; no probe result. [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
