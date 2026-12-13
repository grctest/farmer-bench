# 25 - Identity-preserved settlement farmer

Lens: conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

**Verdict: works with gaps.** Gates fail closed and a conforming lot is paid the capped per-unit premium in cash. But the published failed-lot discount is not reachable at the specialty outlet for any programme except canola feed diversion, and the premium is per lot unit with no unit guard outside the flower programmes.

## Method

Source-only audit. No runtime probe, no dispatcher run, no full test/check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed". Docs read: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`, `README.md`.

## Documents

| # | Stage | Document |
|---|-------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Contract and tools | [02-contract-and-tools.md](02-contract-and-tools.md) |
| 3 | Identity gates | [03-identity-gates.md](03-identity-gates.md) |
| 4 | Premium | [04-premium.md](04-premium.md) |
| 5 | Failed lot | [05-failed-lot.md](05-failed-lot.md) |
| 6 | Gate independence | [06-gate-independence.md](06-gate-independence.md) |
| 7 | Settlement path | [07-settlement-path.md](07-settlement-path.md) |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Scorecard

| Stage | Exposed | Reachable | Functional |
|-------|---------|-----------|------------|
| 1 Orientation | partial (contract docs, lot programme; gates only after `sample_lot`) | yes | partial |
| 2 Contract and tools | yes (6 tools registered) | yes | yes |
| 3 Identity gates | yes | yes | yes - all gates fail closed |
| 4 Premium | yes | yes | yes - capped, paid in cash; unit-agnostic |
| 5 Failed lot | yes | canola only | partial - most failures reject instead of discounting |
| 6 Gate independence | yes | yes | yes - each false gate blocks |
| 7 Settlement path | yes (`settle_specialty_contract`) | yes | yes - cash posts; malting report mismatch |
| 8 Settlement/evidence | partial | yes | premium reaches cash; no gate line in observation |

## Severity summary

- High: 2
- Medium: 3
- Low: 3

See [findings-and-fixes.md](findings-and-fixes.md).
