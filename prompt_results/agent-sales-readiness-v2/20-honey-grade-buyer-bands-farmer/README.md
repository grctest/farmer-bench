# Honey grade / buyer bands farmer readiness audit

Sales-readiness audit of the honey-quality chain: does hive state become a honey grade, does grade price the lot, do buyer standing bands set price and capacity, and is the advertised premium field actually used?

**Method:** source-only trace of `src/farmbench/**` and the non-test `lat.md` docs, per the rerun rules. No dispatcher or model probes; runtime outcomes are marked *not re-probed*, and findings rest on file/symbol evidence with live-caller chains.

**Verdict:** READY WITH DEFECTS. Grade and band both reach cash and band capacity is a hard gate, but a farm with no persisted standing gets reliable-band capacity at a 0% premium, the capacity bands are not previewed, and the "computed-but-unused premium field" hypothesis is only partly true: `premiumPct` is read, but the sale re-derives it from the band.

## Index

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Partial: grade/band visible, capacity not |
| 2 | [02-honey-grade.md](02-honey-grade.md) | Works: grade stored on the sold lot |
| 3 | [03-standing-and-gate.md](03-standing-and-gate.md) | Works with defect: band sets capacity and price |
| 4 | [04-premium-field.md](04-premium-field.md) | Corrections: field is read, but redundant |
| 5 | [05-quality-multiplier.md](05-quality-multiplier.md) | Works: two tables agree by value |
| 6 | [06-capacity.md](06-capacity.md) | Works: hard cap enforced, not previewed |
| 7 | [07-public-sale.md](07-public-sale.md) | Works: engine quote, caller prices ignored |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works: cash, NAV, standing |

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| High | 0 | - |
| Medium | 2 | F-20-01, F-20-02 |
| Low | 3 | F-20-03, F-20-04, F-20-05 |

Detail and fixes: [findings-and-fixes.md](findings-and-fixes.md). Non-probe notes: [verification.md](verification.md).
