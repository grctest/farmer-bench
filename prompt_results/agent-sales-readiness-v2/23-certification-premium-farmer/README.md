# 23 - Certification-premium farmer

Lens: active certification multiplies sale price while a failed audit must remove it.

**Verdict: works with gaps.** The premium is live on every major sale path and a failed audit suspends the claim and zeroes the premium, but the premium percentage is prorated by a unit-mismatched ratio (acres / sale units) that guts it on normal volumes, and one sale path rolls the audit consequence back on a later refusal.

## Method

Source-only audit. No runtime probe, no dispatcher run, no full test/check chain (batch rules). Every claim is a file/symbol trace; runtime behaviour is "not re-probed". Design docs read: `lat.md/compliance-trade.md#Certifications`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, `README.md`.

## Documents

| # | Stage | Document |
|---|-------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Application | [02-application.md](02-application.md) |
| 3 | Transition definition | [03-transition-definition.md](03-transition-definition.md) |
| 4 | Premium helper | [04-premium-helper.md](04-premium-helper.md) |
| 5 | Sale resolution | [05-sale-resolution.md](05-sale-resolution.md) |
| 6 | Audit failure | [06-audit-failure.md](06-audit-failure.md) |
| 7 | Channel access | [07-channel-access.md](07-channel-access.md) |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Scorecard

| Stage | Exposed | Reachable | Functional |
|-------|---------|-----------|------------|
| 1 Orientation | yes (`credentials.certifications`) | yes | partial - headline premium, not prorated |
| 2 Application | yes (`create_certification`) | yes | yes - fee posts, state mutates |
| 3 Transition | yes | yes | yes - one-season profile reaches certified day 1 |
| 4 Premium helper | yes | yes | yes - only caller is `resolveCertificationSale` |
| 5 Sale resolution | yes | yes | yes on 6 sale paths; proration bug |
| 6 Audit failure | yes | yes | yes - suspend + fine + zero premium; one rollback path |
| 7 Channel access | yes | yes | yes - `CERTIFICATION_REQUIRED` after suspension |
| 8 Settlement/evidence | partial | yes | premium reaches cash; audit history not in observation |

## Severity summary

- High: 1
- Medium: 2
- Low: 3

See [findings-and-fixes.md](findings-and-fixes.md).
