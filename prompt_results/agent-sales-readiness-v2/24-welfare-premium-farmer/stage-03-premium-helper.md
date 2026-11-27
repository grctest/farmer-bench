# Stage 3: Premium helper

**Auditor question.** Find live callers of welfarePremiumMultiplier; does a score above 65 raise cash?

## Design claim

Above 65 should pay up to +8%; below 50 should pay less than par.

## Source-verified evidence

`engine/livestock-welfare.ts#welfarePremiumMultiplier` (`:69-84`): `<50` → `0.9 + score/50*0.1`; `50..65` → 1; `>65` → `1 + (score-65)/35*0.08`. Live callers: `tools/livestock/registry-livestock-sales.ts:827` (weighted `herdWelfare` → `baseRevenueCents:975`), `engine/livestock-processing.ts:771,854`, `tools/registry/markets.ts:1433` (published), `engine/buyer-standing.ts` via reputation blend. The sale multiplier multiplies the catalog price and posts cash/receivables at `registry-livestock-sales.ts:975,1161`, with `welfareScore`/`welfareMultiplier` echoed at `:1264`.

## Runtime / artifact evidence

Pure-helper probe: scores 40/50/65/85/100 → 0.98/1/1/1.046/1.08; thresholds 50 and 65 confirmed. Runtime-probed pure helper.

## Verdict

**WORKS — premium and penalty are multiplied into settled cash.**

## Fix

None.

