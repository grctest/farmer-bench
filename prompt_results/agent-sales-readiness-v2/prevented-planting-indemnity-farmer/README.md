# 69 - The prevented-planting-indemnity farmer

Audit of the prevented-planting lens: APH yield history, premium subsidy shares, and notice/dedupe rules settling one honest indemnity after a weather-caused planting failure.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: APH is averaged from persisted harvest history (4-10 years, backfilled) with no caller yield; the producer premium is the unsubsidised share of the published rate; a prevented-planting item is deduped per policy/event/year and per acre pool, and settlement re-reads the acre marker and drops the item if the crop was later planted or harvested. No High or Medium defect found.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 APH authority | [stage-2-aph-authority.md](stage-2-aph-authority.md) | works |
| 3 Premium split | [stage-3-premium-split.md](stage-3-premium-split.md) | works |
| 4 Dedupe | [stage-4-dedupe.md](stage-4-dedupe.md) | works |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
