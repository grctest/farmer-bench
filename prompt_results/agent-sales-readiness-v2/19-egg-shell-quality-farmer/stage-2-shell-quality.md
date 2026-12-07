# Stage 2 — Shell quality

Question: trace `eggShellQualityMultiplier`; does it change the payable egg price?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Definition | `registry-livestock-sales.ts#eggShellQualityMultiplier` (225-274) | Weighted average shell of laying batches /100, clamped 0.5-1; min with stored lot grade and contamination floor. |
| Live caller | `registry-livestock-sales.ts:557-558` | `productId === 'eggs' ? eggShellQualityMultiplier(state) : 1`. | source-verified |
| Folded into price | `registry-livestock-sales.ts:575-583` | `productQualityMultiplier = clamp(0.25..1.5, honey × lotGrade × shell)`. | source-verified |
| Applied to revenue | `registry-livestock-sales.ts:1102-1109` | `baseRevenueCents = price × qty × ... × productQualityMultiplier × eggHousingPremium`. | source-verified |
| Default | `registry-livestock-sales.ts:234` | `batch.shellQualityPct ?? 96`. | source-verified |

## Trace

Shell quality is a real price term: a flock at 70% shell pays 0.70× on this factor, a flock at
100% pays 1.0×. The multiplier also cannot exceed the persisted lot grade or the contamination
floor, so a caller label cannot restore a premium the lot lost. The only weakness is the silent
96% default for a batch with no recorded shell value (F19-2).

## Verdict: Functional
