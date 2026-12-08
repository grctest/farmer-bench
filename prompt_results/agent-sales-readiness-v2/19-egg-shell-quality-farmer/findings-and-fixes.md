# Findings and fixes — egg-shell-quality farmer

No Critical, High or Medium findings: shell quality, lot grade and housing premium all reach the
payable egg price.

## [INVALIDATED] F19-1 `RANGE_EGG_PREMIUM_PCT` has no caller (Low)

- **Evidence class:** source-verified (two targeted greps).
- **Where:** `src/farmbench/engine/grazing.ts:122`; live path is
  `registry-livestock-sales.ts#eggHousingPremiumMultiplier:284-298` →
  `housing.ts#eggPremiumMultiplierFor:297-299`.
- **Why it matters:** a published constant with no reader invites an agent or test to believe it
  is the authority. The economic premium is not affected.
- **Fix:** delete the alias, or make the sale read it so there is one expression of the 12%.
- **Regression (positive):** free-range eggs settle at exactly `1 + RANGE_EGG_PREMIUM_PCT`.
- **Regression (negative):** confinement eggs settle at the un-premiumed base.

Invalidated: the alias does have a reader - `grazing.ts:1010` prices the free-range leg of the
housing pair fixture as `Math.round(eggBase * (1 + RANGE_EGG_PREMIUM_PCT))`
(`grazing.ts:122, 1003-1022`). It is still not on the sale path (the sale reads
`eggPremiumMultiplierFor` directly at `registry-livestock-sales.ts:284-298`), but the claim
"published constant with no reader" is false in current source.

## F19-2 Unset shell quality silently pays 0.96 (Low)

- **Evidence class:** source-verified.
- **Where:** `registry-livestock-sales.ts:234` (`batch.shellQualityPct ?? 96`), also
  `poultry.ts:370/451/477/678`.
- **Why it matters:** a flock with no recorded shell value loses 4% with no explanation or
  alert, which is hidden state rather than a modeled outcome.
- **Fix:** treat an unset value as 100 with an explicit "unmeasured" flag, or surface the default
  in the quality alert.
- **Regression (positive):** an unmeasured flock prices at 1.0 and reports
  `shellQualitySource: 'default'`.
- **Regression (negative):** a flock measured at 90% prices at 0.9.
- **Re-verified:** `registry-livestock-sales.ts:234` and the weighted-average fallback at
  `:250`; the same `?? 96` default appears at `poultry.ts:370`, `:451` and `:477`
  (source-verified).

## F19-3 Shell basis ignores non-laying flocks (Low)

- **Evidence class:** source-verified.
- **Where:** `registry-livestock-sales.ts:229-236` filters `batch.phase === 'laying'`.
- **Why it matters:** during molt or rearing the shell term silently drops back to the lot grade
  only, so the same eggs can price differently depending on flock phase.
- **Fix:** fall back to the last recorded shell value when no batch is laying.
- **Regression (positive):** selling stored eggs during molt keeps the last shell multiplier.
- **Regression (negative):** a fresh flock with no history prices at the default.
- **Re-verified:** `registry-livestock-sales.ts:229-236` filters `phase === 'laying'` and
  `birdCount > 0`, and `:239-252` returns a neutral 1 when no laying batch exists
  (source-verified).

## New findings (enhancement pass)

## NEW-01 Egg shell/lot multiplier reads every stored egg lot, not the lots being sold (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:557-558` calls
  `eggShellQualityMultiplier(state)` with no `lots` argument; the parameter defaults to
  `state.inventory` (`:225-227`) and the function takes the minimum over every egg lot
  (`:253-263`) plus the contamination floor (`:267-273`). The sale's own filtered `lots` list
  exists at `:533-535`.
- **Why it matters:** one stored B-grade (`:218-221`) or contaminated egg lot anywhere in
  inventory caps the price of every egg sale, even a sale of clean A-grade eggs. It is hidden
  cross-lot state: the sale response reports the throttled multipliers but not which lot caused
  them, and an agent cannot see the coupling from the lots it is selling.
- **Fix:** pass the sale's `lots` to `eggShellQualityMultiplier(state, lots)` at `:557-558` so
  shell, grade and contamination floors price only the lots being sold; keep the flock term
  global.
- **Regression (positive):** with a clean A-grade sale lot and an unsold B-grade lot in
  inventory, the sale prices at the A-grade multipliers.
- **Regression (negative):** selling the B-grade lot itself still prices at 0.6, and a
  contaminated lot is still refused by the food-safety gate.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F19-1 | Invalidated: `RANGE_EGG_PREMIUM_PCT` is read at `grazing.ts:1010`; the sale still uses `eggPremiumMultiplierFor` directly. |
| F19-2 | Confirmed Low; re-verified at `registry-livestock-sales.ts:234, 250` and `poultry.ts:370, 451, 477`. |
| F19-3 | Confirmed Low; re-verified at `registry-livestock-sales.ts:229-252`. |
| NEW-01 | New Medium: shell/lot multiplier is computed over all stored egg lots instead of the lots being sold. |

Counts: 2 confirmed, 0 corrected, 1 invalidated, 1 new. No finding was superseded and no
runtime probe was run.
