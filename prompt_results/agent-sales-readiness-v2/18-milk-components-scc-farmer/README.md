# Milk components / SCC farmer readiness audit

Sales-readiness audit of the milk-quality chain: do butterfat, protein, SCC tiers, grade and cold-chain breaks actually decide the milk check, and can an agent see and manage them?

**Method:** source-only trace of `src/farmbench/**` and the non-test `lat.md` docs, per the rerun rules. No dispatcher or model probes; runtime outcomes are marked *not re-probed*, and findings rest on file/symbol evidence with live-caller chains.

**Verdict:** READY WITH DEFECTS. Components and SCC reach cash through a live settlement multiplier, grade is a deliberate label rather than a second price, and spoilage/cold-chain penalties are real - but two conflicting cold-chain gates make the partial tank-dump discount unreachable at sale, and the agent cannot see milk components or the settlement multiplier before selling.

## Index

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Partial: SCC/tank visible, components/multiplier not |
| 2 | [02-component-pricing.md](02-component-pricing.md) | Works: fat/protein change the multiplier and cash |
| 3 | [03-scc-adjustment.md](03-scc-adjustment.md) | Works: SCC tiers reach the multiplier |
| 4 | [04-milk-grade.md](04-milk-grade.md) | Works as label: grade not priced twice |
| 5 | [05-spoilage.md](05-spoilage.md) | Works with defect: cold-chain discount partly unreachable |
| 6 | [06-product-sale.md](06-product-sale.md) | Works: engine quote, caller prices ignored |
| 7 | [07-milk-and-block.md](07-milk-and-block.md) | Works: milk is saleable; cheese/butter separate lines |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works: cash, persisted lot truth, standing |

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| High | 0 | - |
| Medium | 2 | F-18-01, F-18-02 |
| Low | 3 | F-18-03, F-18-04, F-18-05 |

Detail and fixes: [findings-and-fixes.md](findings-and-fixes.md). Non-probe notes: [verification.md](verification.md).
