# Mycotoxin / PHI downgrade farmer readiness audit

Sales-readiness audit of the contamination-penalty chain: does harvesting inside a spray interval or holding wet grain actually change grade, buyer acceptance and cash, and is a flagged lot recoverable?

**Method:** source-only trace of `src/farmbench/**` and the non-test `lat.md` docs, per the rerun rules. No dispatcher or model probes were run; runtime outcomes are marked *not re-probed* and findings rest on file/symbol evidence with live-caller chains.

**Verdict:** READY WITH DEFECTS. PHI breaches, mycotoxin risk and residue failures are all real and priced, but a residue-failed lot becomes permanently unsaleable inventory with no lawful disposal, and PHI is priced on whole-field harvest while being a hard block on zoned harvest.

## Index

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Works: PHI, wet-held lots, residue status visible |
| 2 | [02-phi-breach.md](02-phi-breach.md) | Works with inconsistency: priced downgrade vs zone block |
| 3 | [03-mycotoxin-risk.md](03-mycotoxin-risk.md) | Works: risk reaches sample grade at settlement |
| 4 | [04-grade-downgrade.md](04-grade-downgrade.md) | Works: `GRADE_DISCOUNTS` prices the settled lot |
| 5 | [05-traceability.md](05-traceability.md) | Partial: hard gate for livestock/processed, advisory for grain |
| 6 | [06-residue-test.md](06-residue-test.md) | Works with defect: failure rejects + fines, no cure path |
| 7 | [07-avoidance-payoff.md](07-avoidance-payoff.md) | Works: penalties are real money (analysis only) |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works: cash, fine, standing, persisted results |

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| High | 0 | - |
| Medium | 2 | F-15-01, F-15-02 |
| Low | 3 | F-15-03, F-15-04, F-15-05 |

Detail and fixes: [findings-and-fixes.md](findings-and-fixes.md). Non-probe notes: [verification.md](verification.md).
