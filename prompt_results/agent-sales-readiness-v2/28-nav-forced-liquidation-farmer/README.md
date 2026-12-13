# 28 - NAV / forced-liquidation farmer

Lens: book value buckets and bankruptcy haircuts must agree with what sales actually realize.

**Verdict: works with gaps.** NAV is one reconciled fold with a holding basis and a forced-liquidation basis that differ only by the published haircut table, and the forced basis drives a real terminal settlement waterfall. The gaps are that the haircuts are policy marks over book values rather than outlet quotes (machinery is knowingly over-marked), and the scored NAV carries an NPC adjustment the published NAV readout does not.

## Method

Source-only audit. No runtime probe, no dispatcher run, no full test/check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed". Docs read: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `README.md`.

## Documents

| # | Stage | Document |
|---|-------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Raw buckets | [02-raw-buckets.md](02-raw-buckets.md) |
| 3 | Growing and perennial value | [03-growing-and-perennial.md](03-growing-and-perennial.md) |
| 4 | Ecosystem value | [04-ecosystem-value.md](04-ecosystem-value.md) |
| 5 | Forced liquidation | [05-forced-liquidation.md](05-forced-liquidation.md) |
| 6 | NAV agreement | [06-nav-agreement.md](06-nav-agreement.md) |
| 7 | Outcome | [07-outcome.md](07-outcome.md) |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Scorecard

| Stage | Exposed | Reachable | Functional |
|-------|---------|-----------|------------|
| 1 Orientation | yes (`get_nav_breakdown`, observation) | yes | yes |
| 2 Raw buckets | yes | yes | yes - all owned asset seams, no double count found |
| 3 Growing/perennial | yes | yes | yes via harvest, not direct sale |
| 4 Ecosystem | yes | yes | yes - settles at programme price; report double-counts settled rows |
| 5 Forced liquidation | yes | yes | yes - drives terminal payout, but marks are policy |
| 6 NAV agreement | yes | yes | partial - NPC adjustment only in scoring |
| 7 Outcome | yes | yes | yes - completed/bankrupt rankable |
| 8 Settlement/evidence | partial | yes | terminal payout real; no sale-quote reconciliation |

## Severity summary

- High: 0
- Medium: 4
- Low: 2

See [findings-and-fixes.md](findings-and-fixes.md).
