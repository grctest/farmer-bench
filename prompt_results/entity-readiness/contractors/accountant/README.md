# Accountant specialist entity audit (`accountant`)

**Entity:** `accountant` paid specialist in FarmBench.
**Method:** source-first, read-only audit. No tests, no check chain and no live model provider were run; no dispatcher probe was authorized.
**Fixed context for every claim below:** seed `contractors-accountant` · ruleset `realism_v1` (the only `RulesetId`) · canonical opening `buildStartingState` (`configId` `standard`: 40 leased acres on F-001, cash 10,000,000¢, operating line 5,000,000¢, 60 layer hens, no owned land, no warehouse receipts) · horizon 365 days (year 0, four phases/day, 1,460 ticks).
**Evidence labels:** *source-verified* (read from current source), *committed-artifact* (existing test/doc, not executed), *runtime-probed* (none), *historical* (older report claim, not authority).

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The request → fee → delayed reply → lender projection path exists end to end, but the accountant's tax deliverables write authoritative tax markers with broken settlement side effects (including a same-night invariant crash), and the projection freshness gate does not exist.
- **Economic: not established; conditional.** Source arithmetic says the 20,000¢ fee can pay for itself only when it is the last missing lender-package document and the borrowing base is material. At the opening state the borrowing base is 0, and the tax markers can cost more than the fee. No seed was run, so no profitability claim is made.

## Documents

| Section-3 stage | Document | Verdict |
|---|---|---|
| 1 Identity, service ID and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Partially functional |
| 2 What it does vs what it records | [02-what-it-does.md](02-what-it-does.md) | Partially functional |
| 3 Best time to engage | [03-best-time.md](03-best-time.md) | Partially functional |
| 4 Worst time and lag consequences | [04-worst-time-lag.md](04-worst-time-lag.md) | Partially functional |
| 5 Booking, lead time and capacity | [05-booking-capacity.md](05-booking-capacity.md) | Partially functional |
| 6 Pricing and reputation | [06-pricing-reputation.md](06-pricing-reputation.md) | Functional (fee path) |
| 7 Service quality and gates | [07-service-quality-gates.md](07-service-quality-gates.md) | Partially functional |
| 8 Cancellation, penalties and failure modes | [08-cancellation-penalties.md](08-cancellation-penalties.md) | Partially functional |
| 9 Interaction with fields, herds, machines and staff | [09-interactions.md](09-interactions.md) | Functional |
| 10 Settlement, ledger and NAV | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) | Partially functional |
| 11 Standing and reputation | [11-standing-reputation.md](11-standing-reputation.md) | Functional (standing-neutral) |
| 12 Profit and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Not verifiable (economics conditional) |
| 13 Invariants, guard paths and 365-day durability | [13-invariants-durability.md](13-invariants-durability.md) | Not functional on the multi-request path |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Method and evidence: [verification.md](verification.md).

## Finding counts

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 4 |
| Medium | 7 |
| Low | 8 |
| **Total** | **20** |

## Three most important findings

1. **ACC-C1 (Critical):** two accountant replies resolving on the same Night append duplicate `tax_election:`/`tax_filed:` markers; `assertProgramsState` throws inside `runTick`, ending the attempt as a harness error.
2. **ACC-H1 (High):** the accountant's `tax_return_filing` deliverable writes the canonical `tax_filed:<year>:…` marker without the day-300 window or the tax settlement done by `file_tax_return`; it permanently blocks the real return and can trigger a Night underpayment penalty.
3. **ACC-H2 (High):** `resolveProjectionArtifact` never checks advice freshness or basis year, so a stale or prior-year cash-flow projection still satisfies the lender package gate.
