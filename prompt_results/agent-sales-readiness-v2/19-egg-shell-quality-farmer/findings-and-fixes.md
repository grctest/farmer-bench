# Findings and fixes — egg-shell-quality farmer

No Critical, High or Medium findings: shell quality, lot grade and housing premium all reach the
payable egg price.

## F19-1 `RANGE_EGG_PREMIUM_PCT` has no caller (Low)

- **Evidence class:** source-verified (two targeted greps).
- **Where:** `src/farmbench/engine/grazing.ts:122`; live path is
  `registry-livestock-sales.ts#eggHousingPremiumMultiplier:284-298` →
  `housing.ts#eggPremiumMultiplierFor:297-299`.
- **Why it matters:** a published constant with no reader invites an agent or test to believe it
  is the authority. The economic premium is not affected.
- **Fix:** delete the alias, or make the sale read it so there is one expression of the 12%.
- **Regression (positive):** free-range eggs settle at exactly `1 + RANGE_EGG_PREMIUM_PCT`.
- **Regression (negative):** confinement eggs settle at the un-premiumed base.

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

## F19-3 Shell basis ignores non-laying flocks (Low)

- **Evidence class:** source-verified.
- **Where:** `registry-livestock-sales.ts:229-236` filters `batch.phase === 'laying'`.
- **Why it matters:** during molt or rearing the shell term silently drops back to the lot grade
  only, so the same eggs can price differently depending on flock phase.
- **Fix:** fall back to the last recorded shell value when no batch is laying.
- **Regression (positive):** selling stored eggs during molt keeps the last shell multiplier.
- **Regression (negative):** a fresh flock with no history prices at the default.
