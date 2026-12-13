# Reputation-as-collateral farmer - agent-readiness audit

Source-only audit of FarmBench for the narrow strategy: deliberately build
counterparty reputation to earn better elevator terms, lower professional fees
and fewer buyer-standing blocks across a season. Runtime behavior was **not
re-probed**; all claims are **source-verified** unless labelled otherwise.

## Audit frame (declared, not executed)

- Seed: `farmbench-audit-114` (fixed audit frame; no run executed)
- Ruleset: `standard`
- Opening scenario: standard opening farm
- Horizon: 365 days / four phases per day

## Index

| Document | Section-3 stage | Verdict |
| --- | --- | --- |
| [01-score-authority.md](01-score-authority.md) | Score authority | Fully functional |
| [02-elevator-terms.md](02-elevator-terms.md) | Elevator terms | Fully functional |
| [03-service-fees.md](03-service-fees.md) | Service fees | Partially functional |
| [04-buyer-block.md](04-buyer-block.md) | Buyer block | Partially functional |
| [05-default-memory.md](05-default-memory.md) | Default memory | Fully functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | REP-01, REP-02 (Medium) |
| [verification.md](verification.md) | Method, evidence, limits | - |

## Overall verdict

**Partially functional.** Reputation is one persisted, bounded authority that
prices sales, terms and blocks across outlets, and defaults are remembered.
The declared multiplier is not applied to every professional fee (REP-01), and a
score-band blacklist has no remediation path (REP-02).
