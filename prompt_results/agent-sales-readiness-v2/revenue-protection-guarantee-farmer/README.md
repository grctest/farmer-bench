# 70 - The revenue-protection-guarantee farmer

Audit of the RMA revenue-protection lens: projected price, harvest price and APH turning into one authority-bound indemnity that reaches cash.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: the calibrated RMA profile is live in enrollment, premium and claim pricing; APH comes from persisted history; timeliness and claim-readiness gates plus a per-year settled stamp give exactly one earned indemnity posting. One Medium settlement finding: the indemnity's actual yield divides harvested bushels by all planted acres including fields still standing, so an unharvested field counts as zero production and inflates the indemnity, while the adjuster hold is time-based rather than evidence-based.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Authority | [stage-2-authority.md](stage-2-authority.md) | works |
| 3 APH basis | [stage-3-aph-basis.md](stage-3-aph-basis.md) | works |
| 4 Timeliness and dedupe | [stage-4-timeliness-and-dedupe.md](stage-4-timeliness-and-dedupe.md) | works |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | works (yield-basis finding) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
