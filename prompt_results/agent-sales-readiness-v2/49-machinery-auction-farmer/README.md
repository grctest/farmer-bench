# 49 - The machinery-auction farmer

Audit of the machinery-auction lens: hammer from book, condition, hours, age and seeded noise; reserve failure and relist cost.

Evidence labels: **source-verified** (file/symbol + caller chain read in this session), **committed-artifact** (checked-in docs/tests), **runtime-probed** (fixed-seed dispatcher run), **historical** (changelog). No dispatcher probe was executed for this report; every claim below is source-verified or committed-artifact, with seed `1` as the stated probe convention.

## Verdict

Works end-to-end: listing, seeded hammer, reserve gate, cash settlement, machine removal and the once-only relist fee all have live dispatcher callers. Two parity/realism gaps: the observation hammer estimate is computed on a different book basis, age basis and seed than settlement, and an auction has no time dimension.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works (with estimate drift) |
| 2 Hammer inputs | [stage-2-hammer-inputs.md](stage-2-hammer-inputs.md) | works |
| 3 Reserve gate | [stage-3-reserve-gate.md](stage-3-reserve-gate.md) | works |
| 4 Settlement | [stage-4-settlement.md](stage-4-settlement.md) | works |
| 5 Relist cost | [stage-5-relist-cost.md](stage-5-relist-cost.md) | works |
| 6 Auction tools | [stage-6-auction-tools.md](stage-6-auction-tools.md) | works |
| 7 Determinism | [stage-7-determinism.md](stage-7-determinism.md) | works (read/settle seed mismatch) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
