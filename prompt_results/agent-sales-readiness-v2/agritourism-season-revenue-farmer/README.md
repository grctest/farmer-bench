# 66 - The agritourism-season-revenue farmer

Audit of the agritourism lens: seasonal offerings, headcount gating, the non-crop policy requirement, standing-scaled gross and separate labour postings.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: `offer_agritourism` is a real mutation gated by offering season, per-offering and daily headcount caps, record caps and a state-decoded active non-crop policy above 20 heads; gross is engine-derived from the offering table scaled by neighbour standing; revenue and labour post as separate balanced ledger entries; standing moves. Medium issue: the owner hours consumed are capped by a private daily limit but never charged against the shared owner-hour budget (`ownerHourConflict` has no agritourism caller).

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Gates | [stage-2-gates.md](stage-2-gates.md) | works |
| 3 Engine-authoritative gross | [stage-3-engine-authoritative-gross.md](stage-3-engine-authoritative-gross.md) | works |
| 4 Separate postings | [stage-4-separate-postings.md](stage-4-separate-postings.md) | works (owner hours not shared) |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
