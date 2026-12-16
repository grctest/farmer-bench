# 61 - The flower-bouquet-value-added farmer

Audit of the bouquet/wreath finished-good lens: published price, bounded shelf life, preserved source grade and spoilage rejection.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention and "no runtime ledger delta measured" where a probe would appear.

## Verdict

Works: `bouquet`, `wreath` and `dried_flowers` are real lines in `PROCESSING_LINES`; a batch consumes a raw flower lot, inherits the source florist grade, books a dated shelf life, posts real labour/energy cash, and the finished-good sale prices from the engine register with the grade haircut. Expiry is enforced twice (Night write-down plus a sale gate). One Medium gap: the processing intake does not run the shared unsound-lot block, so a cull/unsound source can be converted and sold as a finished good (at the cull haircut) instead of being refused like every other outlet.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Finishing lines | [stage-2-finishing-lines.md](stage-2-finishing-lines.md) | works |
| 3 Grade preservation | [stage-3-grade-preservation.md](stage-3-grade-preservation.md) | works |
| 4 Published price | [stage-4-published-price.md](stage-4-published-price.md) | works (literal register) |
| 5 Shelf life and spoilage | [stage-5-shelf-life-and-spoilage.md](stage-5-shelf-life-and-spoilage.md) | works |
| 6 Sale tool | [stage-6-sale-tool.md](stage-6-sale-tool.md) | works (intake gap) |
| 7 Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
