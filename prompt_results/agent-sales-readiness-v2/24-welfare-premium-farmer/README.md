# 24 - Welfare-premium farmer

Lens: welfare above 65 pays a premium, below 50 penalizes, including processor acceptance.

**Verdict: works with gaps.** The welfare score is derived, care actions move it, the premium/penalty is multiplied into product and processor payouts, and the processor rejects below the floor. The gaps are calibration and transparency: the 8% maximum is unreachable, the published thresholds are not in the observation, and product lots price on current herd welfare rather than the welfare at production.

## Method

Source-only audit. No runtime probe, no dispatcher run, no full test/check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed". Docs read: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`, `README.md`.

## Documents

| # | Stage | Document |
|---|-------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Care actions | [02-care-actions.md](02-care-actions.md) |
| 3 | Premium helper | [03-premium-helper.md](03-premium-helper.md) |
| 4 | Penalty band | [04-penalty-band.md](04-penalty-band.md) |
| 5 | Minimum standard | [05-minimum-standard.md](05-minimum-standard.md) |
| 6 | Processor acceptance | [06-processor-acceptance.md](06-processor-acceptance.md) |
| 7 | Public sale | [07-public-sale.md](07-public-sale.md) |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Scorecard

| Stage | Exposed | Reachable | Functional |
|-------|---------|-----------|------------|
| 1 Orientation | yes (`welfare.score/band/premiumMultiplier`) | yes | partial - 65/50 thresholds not published |
| 2 Care actions | yes (`husbandry_task`) | yes | yes - moves bedding, care, health, procedure components |
| 3 Premium helper | yes | yes | yes - live in product and processor settlement |
| 4 Penalty band | yes | yes | yes but shallow (0.2% at 49) |
| 5 Minimum standard | yes | yes | yes - per-herd delivery rejection |
| 6 Processor acceptance | yes | yes | yes - rejects below 50, reprices by welfare |
| 7 Public sale | yes (`sell_spot`, direct channel) | yes | yes - caller price refused |
| 8 Settlement/evidence | partial | yes | premium lands in payout/receivable; no welfare line in reports |

## Severity summary

- High: 0
- Medium: 3
- Low: 4

See [findings-and-fixes.md](findings-and-fixes.md).
