# Stage 3 — SCC adjustment

Question: find live callers of `sccPriceAdjustmentCentsPerCwt`; does an SCC tier change cash?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Definition | `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` (282-316) | Premium ≤100k cells/mL (+40 c/cwt), penalty 350-500k (-75), reject ≥750k or antibiotic screen. | source-verified |
| Live caller | `dairy-operations.ts:1116-1126` inside `milkSettlementMultiplier` | Converts the adjustment into `sccDiscount` clamped 0-1.25; `netMultiplier = component × sccDiscount`, 0 when rejected. | source-verified |
| Second caller | `dairy-operations.ts#milkSccDiscountFactor` (1036-1043) | Delegates to the same settlement table. | source-verified |
| Applied to cash | `registry-livestock-sales.ts:1113-1117` | Net multiplier applied to revenue. | source-verified |
| Rejection path | `dairy-operations.ts:1081-1090` | Positive antibiotic screen returns `ANTIBIOTIC_SCREEN_POSITIVE` before posting. | source-verified |

## Trace

The adjustment is not an uncalled calibration: `milkSettlementMultiplier` calls it once and folds
it into the one net multiplier the sale applies. A premium-band SCC raises the multiplier, the
penalty band lowers it, and a rejection zeroes the milk price and blocks the sale with a named
code.

## Verdict: Functional

Minor: the 500k-750k band receives the same zero adjustment as the 100k-350k band (F18-3), but the
sale's 400k SCC dump gate refuses those lots earlier.
