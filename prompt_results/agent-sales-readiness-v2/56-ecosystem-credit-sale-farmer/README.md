# 56 - The ecosystem-credit-sale farmer

Audit of the ecosystem-credit lens: evidence-gated verification, payment, clawback, expiry, two settlement paths and a scored NAV bucket.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: evidence gates issuance (`verifyEcosystemCreditsFromState`), payment posts cash once, the manual tool and the Night auto-sweep share one ledger once key and one settlement marker so a credit cannot be paid twice, clawback debits cash/payable and docks standing, expiry has an economic effect, and `ecosystemNavCents` feeds a real scored NAV bucket. Medium issues: the two settlement paths price at different authorities (stored quote vs current programme price), and expiry settles without applying the permanence clawback the manual cancel path would.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Evidence gate | [stage-2-evidence-gate.md](stage-2-evidence-gate.md) | works |
| 3 Payment | [stage-3-payment.md](stage-3-payment.md) | works |
| 4 Two paths | [stage-4-two-paths.md](stage-4-two-paths.md) | works (price divergence) |
| 5 Clawback | [stage-5-clawback.md](stage-5-clawback.md) | works |
| 6 Expiry | [stage-6-expiry.md](stage-6-expiry.md) | works (no clawback) |
| 7 NAV visibility | [stage-7-nav-visibility.md](stage-7-nav-visibility.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
