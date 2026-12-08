# 56 - Ecosystem-credit-sale farmer

Audit of the ecosystem-credit lens: evidence-gated verification, payment, clawback and expiry, with two settlement paths and NAV scoring, over a 365-day season.

## Overall verdict

**Partially functional -> Partially functional** (original verdict -> enhanced verdict; not re-graded).

- **Technical result:** the core loop is real. Verification is evidence-gated from state (`verifyEcosystemCreditsFromState`), the manual sale tool posts cash, a Night sweep expires records and auto-settles verified credits, a second auto-settlement path exists in the financial lifecycle, cancellation posts a real clawback and reduces processor standing, and there is a scored ecosystem-credit NAV bucket. Note-based dedupe prevents double payment between the manual and automatic paths.
- **Economic result:** credit value reaches cash, NAV and buyer standing. The weaknesses are that settlement paths use different valuation authorities (persisted quote vs recomputed programme price), and the sales observation slice hardcodes `settlementQuoteCents: 0` and `evidenceLogged: 0`, hiding payment terms and evidence from the agent.

### Enhancement pass

Re-verified from current source (no runtime probe): 4 findings confirmed, 1 corrected, 0 invalidated, 1 new. F56-1's scope was corrected: the manual settlement tool shares path B's recomputed price, so three paths use two authorities. The new Medium finding is a clawback mismatch: the cancel tool counts whole years without the day-of-year adjustment used by the published pending-clawback projection. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation / 2 Evidence gate | [stage-01-orientation-evidence.md](stage-01-orientation-evidence.md) |
| 3 Payment / 4 Two paths | [stage-02-payment-two-paths.md](stage-02-payment-two-paths.md) |
| 5 Clawback / 6 Expiry / 7 NAV visibility | [stage-03-clawback-expiry-nav.md](stage-03-clawback-expiry-nav.md) |
| 8 Settlement and evidence | [stage-04-evidence.md](stage-04-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, "standard diversified farm", 365 days; not re-probed.
