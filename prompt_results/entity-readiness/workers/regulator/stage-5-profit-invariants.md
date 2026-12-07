# Regulator stage 8: profit, invariants and repeatability

| Item | Evidence | Class |
| --- | --- | --- |
| Reputation persisted across tick (state field) | `src/farmbench/engine/state/types.ts:471` | source-verified |
| Invariant re-checked by invariant hub | `src/farmbench/engine/state/invariants-community.ts:196` | source-verified |
| Standing survives reload/re-price | `src/farmbench/engine/state/invariants-standing-reload.ts:67` | source-verified |
| Score is not valued into NAV | `src/farmbench/engine/reputation.ts:7` | source-verified |
| Economic channel is buyer price/terms only | `src/farmbench/engine/buyer-standing.ts:82` | source-verified |

## Reconciliation (source-derived, not a runtime probe)

A regulator price multiplier at neutral (50) is exactly 1.0, so `regulatorComplianceFactor` is exactly 1.0 and untouched saves do not drift (`src/farmbench/engine/buyer-standing.ts:79` comment, arithmetic of `0.95+50/1000`). A single severe violation (-12) moves 50 -> 38 (still `neutral` band, since >=35), price multiplier 0.95+0.038 = 0.988, compliance factor 1 + (-0.012)*0.25 = 0.997. Ten severe violations would cross to `watch` and materially cut sale price. There is no money mint: the regulator only writes a bounded score and the fine path debits cash.

## Repeatability

`createReputationState` seeds every key once (`src/farmbench/engine/reputation.ts:483`); `adjustReputation` replaces only the touched record and preserves the rest (`src/farmbench/engine/reputation.ts:244`). A second season therefore reads the persisted standing; there is no per-year reset of the regulator record. Second-cycle behaviour is **not re-probed**.

Verdict: **fully functional** technically; economic viability **not verifiable** from source alone (no dispatcher probe; reputation is not an asset).
