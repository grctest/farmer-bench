# Stored-quality aging farmer readiness audit

Sales-readiness audit of the storage-aging chain: does nightly storability loss actually regrade stored grain, can the agent see it coming, and does drying recover the price?

**Method:** source-only trace of `src/farmbench/**` and the non-test `lat.md` docs, per the rerun rules. No dispatcher or model probes; runtime outcomes are marked *not re-probed*, and findings rest on file/symbol evidence with live-caller chains.

**Verdict:** READY WITH DEFECTS. Aging is live and reaches the sale price through the lot grade, but drying cannot recover a storage-aged grade (it only regrades wet grain), the observation does not show stored days or expected degradation for grain, and aged malting/feed lots are regraded without a value write-down.

## Index

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Partial: grade visible, stored days/degradation not |
| 2 | [02-nightly-aging.md](02-nightly-aging.md) | Works: Night sweep mutates stored lots |
| 3 | [03-grade-after-days.md](03-grade-after-days.md) | Works with defect: multiple writers, NAV lag |
| 4 | [04-drying-recovery.md](04-drying-recovery.md) | Broken for aged grain: drying only fixes `high moisture` |
| 5 | [05-tool-exposure.md](05-tool-exposure.md) | Works: storage/drying/sale tools reachable |
| 6 | [06-settlement-coupling.md](06-settlement-coupling.md) | Works: settlement uses the regraded lot |
| 7 | [07-timing-payoff.md](07-timing-payoff.md) | Works: real grade ladder (analysis only) |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works: cash, ledger loss, NAV shrink |

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| High | 0 | - |
| Medium | 3 | F-17-01, F-17-02, F-17-03 |
| Low | 2 | F-17-04, F-17-05 |

Detail and fixes: [findings-and-fixes.md](findings-and-fixes.md). Non-probe notes: [verification.md](verification.md).
