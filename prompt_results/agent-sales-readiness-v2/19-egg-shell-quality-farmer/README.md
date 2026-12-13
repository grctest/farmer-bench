# Egg-shell-quality farmer readiness audit

Sales-readiness audit of the egg-quality chain: does shell quality scale egg revenue, does housing-guide compliance pay, and is the range premium live at settlement rather than only on paper?

**Method:** source-only trace of `src/farmbench/**` and the non-test `lat.md` docs, per the rerun rules. No dispatcher or model probes; runtime outcomes are marked *not re-probed*, and findings rest on file/symbol evidence with live-caller chains.

**Verdict:** READY WITH DEFECTS. Shell quality and the free-range housing premium both reach cash, but a B-grade egg lot is discounted twice through two disagreeing grade tables, the range premium is not aggregated worst-case across contributing lots, and `RANGE_EGG_PREMIUM_PCT` itself is only used by the test fixture.

## Index

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Partial: shell quality visible, sale terms not |
| 2 | [02-shell-quality.md](02-shell-quality.md) | Works: multiplier reaches paid price and output |
| 3 | [03-grade-multiplier.md](03-grade-multiplier.md) | Broken: egg grade discounted twice |
| 4 | [04-housing-guide.md](04-housing-guide.md) | Works: matrix premium live via `eggHousingPremiumMultiplier` |
| 5 | [05-range-premium.md](05-range-premium.md) | Works with defect: constant test-only, premium first-lot |
| 6 | [06-public-sale.md](06-public-sale.md) | Works: engine quote, caller prices ignored |
| 7 | [07-quality-payoff.md](07-quality-payoff.md) | Works: real gap (analysis only) |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works: cash, lot value removal, standing |

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| High | 0 | - |
| Medium | 2 | F-19-01, F-19-02 |
| Low | 3 | F-19-03, F-19-04, F-19-05 |

Detail and fixes: [findings-and-fixes.md](findings-and-fixes.md). Non-probe notes: [verification.md](verification.md).
