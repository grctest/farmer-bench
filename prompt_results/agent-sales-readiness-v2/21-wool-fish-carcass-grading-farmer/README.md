# Wool / fish / carcass grading farmer readiness audit

Sales-readiness audit of animal-product grading: which products exist, whether wool, fish and carcass grades reach settled cash, and whether dressing yields are consistent.

**Method:** source-only trace of `src/farmbench/**` and the non-test `lat.md` docs, per the rerun rules. No dispatcher or model probes; runtime outcomes are marked *not re-probed*, and findings rest on file/symbol evidence with live-caller chains.

**Verdict:** READY WITH DEFECTS. Wool, fish and carcass grades all reach real settlement, but a C-grade fish lot is a permanent unsaleable dead end, and dressing share is species-specific at the processor yet hard-coded 0.74 for every species at the auction.

## Index

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Partial: lot grades visible, dressing yield not |
| 2 | [02-product-existence.md](02-product-existence.md) | Works with note: fish is engine-only, not a catalog product |
| 3 | [03-wool-price.md](03-wool-price.md) | Works: rate books value; catalog settles |
| 4 | [04-fish-grade.md](04-fish-grade.md) | Works with defect: grade prices and blocks, no cure |
| 5 | [05-grade-multipliers.md](05-grade-multipliers.md) | Works: consumed by animal-product sales |
| 6 | [06-processor-acceptance.md](06-processor-acceptance.md) | Works: rejection blocks; multiplier is a readout |
| 7 | [07-dressing-yield.md](07-dressing-yield.md) | Broken consistency: 0.74 vs species shares |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works: cash, receivables, standing |

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| High | 0 | - |
| Medium | 2 | F-21-01, F-21-02 |
| Low | 4 | F-21-03, F-21-04, F-21-05, F-21-06 |

Detail and fixes: [findings-and-fixes.md](findings-and-fixes.md). Non-probe notes: [verification.md](verification.md).
