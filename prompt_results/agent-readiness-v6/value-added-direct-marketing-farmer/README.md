# Value-added processing + direct-marketing farmer audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour: **not re-probed** (source-only audit).

## Overall verdict: Fully functional

Every stage of the narrow tech tree passes the source-level gates: lines can be built, raw lots processed within daily capacity, shelf life advanced at Night, finished goods sold through the direct/specialty/product outlets with lineage and spoilage gates, and receivables collected. One Low finding remains.

Enhancement pass (source re-verification): original verdict -> enhanced verdict: **Fully functional -> Fully functional (unchanged)**. Counts: confirmed 1, corrected 0, invalidated 0, new 0. See [findings-and-fixes.md](./findings-and-fixes.md).

- **Technical result:** fully functional at the source level. The previously-open High F10-01 (specialty outlet selling spoiled finished goods) is **resolved**: `finishedGoodSaleGate` now returns `EXPIRED_PRODUCT` for a spoiled batch (`value-added-processing.ts:443`) and the specialty outlet rejects any non-null block (`markets-specialty.ts:967-983`).
- **Economic result:** not established. No fixed-seed 365-day profitability run was executed; payback is not claimed.

## Stages

| # | Stage | Verdict | Document |
|---|-------|---------|----------|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](./stage-1-orientation.md) |
| 2 | Raw supply | Fully functional | [stage-2-raw-supply.md](./stage-2-raw-supply.md) |
| 3 | Capital | Fully functional | [stage-3-capital.md](./stage-3-capital.md) |
| 4 | Processing | Fully functional | [stage-4-processing.md](./stage-4-processing.md) |
| 5 | Shelf life | Fully functional | [stage-5-shelf-life.md](./stage-5-shelf-life.md) |
| 6 | Marketing | Fully functional | [stage-6-marketing.md](./stage-6-marketing.md) |
| 7 | Profit | Partially functional (economic unproven) | [stage-7-profit.md](./stage-7-profit.md) |

## Findings summary

- Critical: 0
- High: 0
- Medium: 0
- Low: 1

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).
