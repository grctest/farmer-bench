# Union representative specialist entity audit (`union_rep`)

Seed `contractors-union-representative` · ruleset `realism_v1` · opening scenario `buildStartingState(loadCatalogBundle())` (standard, full observability, no perturbation) · horizon 365 days / 1,460 ticks. Source-first audit; **runtime was not re-probed** (no operator authorization), no tests were run, no live model provider was called.

## Verdict

**Overall: Partially functional.**

- **Technical support: Partially functional.** The full loop exists in source - provider-visible request (`manage_consultation` and `consult_union_rep`), one 5,000c balanced ledger posting, Night reply on the `consult.reliability` stream, persisted record + observation cards, and a `pay_payroll` hold - but the advertised wage/working-condition effect and the second-opinion recovery are missing, and the deadline/enabling-tool surfaces mislead.
- **Economic result: Not viable.** 5,000c buys no positive outcome; the only possible effect is a payroll hold carrying compounding late penalties. The engagement is strictly dominated by not engaging. This is a structural argument from source, not a single-seed profitability claim.

## Findings by severity

12 findings: **0 Critical, 3 High, 4 Medium, 5 Low.**

| Severity | IDs |
|---|---|
| High | UR-01 (no wage/condition effect; only payroll gated), UR-02 (second-opinion recovery dead), UR-03 (fee economically dominated) |
| Medium | UR-04 (advice ungrounded in labour state), UR-05 (arrivalDay vs usable day), UR-06 (last-day booking unreadable), UR-07 (crop enabling tools for labour advice) |
| Low | UR-08 (freshness boundary), UR-09 (schema/fallback/alias/error-data drift), UR-10 (invariant gaps), UR-11 (retention/id monotonicity), UR-12 (documentation drift) |

Full detail and proposed fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

Each document carries an evidence matrix (gate, exact source symbol, evidence class) and the complete trace from public tool/schema through dispatcher, handler, engine mutation, Night caller, persisted state/invariant, observation and ledger/NAV.

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, service ID and discovery | [01-identity-service-id-discovery.md](01-identity-service-id-discovery.md) | Pass (Low drift UR-09) |
| 2 | What it does versus what it records | [02-what-it-does-vs-records.md](02-what-it-does-vs-records.md) | Fail - partially functional (UR-01, UR-04) |
| 3 | Best time to engage | [03-best-time-to-engage.md](03-best-time-to-engage.md) | Partial (UR-05) |
| 4 | Worst time to engage and lag consequences | [04-worst-time-and-lag.md](04-worst-time-and-lag.md) | Partial (UR-06) |
| 5 | Booking, lead time and capacity | [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) | Pass (Low UR-11) |
| 6 | Pricing and reputation | [06-pricing-and-reputation.md](06-pricing-and-reputation.md) | Partial (UR-03, UR-12) |
| 7 | Service quality and gates | [07-service-quality-and-gates.md](07-service-quality-and-gates.md) | Partial (UR-02, UR-04, UR-07) |
| 8 | Cancellation, penalties and failure modes | [08-cancellation-penalties-failures.md](08-cancellation-penalties-failures.md) | Pass (Low UR-09) |
| 9 | Interaction with fields, herds, machines and staff | [09-interactions-with-farm-state.md](09-interactions-with-farm-state.md) | Pass (no union-specific finding) |
| 10 | Settlement, ledger and NAV | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) | Pass |
| 11 | Standing and reputation | [11-standing-and-reputation.md](11-standing-and-reputation.md) | Pass - standing-neutral, flagged (UR-12) |
| 12 | Profit and repeatability | [12-profit-and-repeatability.md](12-profit-and-repeatability.md) | Repeatable technically; not economically viable (UR-03) |
| 13 | Invariants, guard paths and 365-day durability | [13-invariants-guards-durability.md](13-invariants-guards-durability.md) | Partial (UR-06, UR-10, UR-11) |

## Three most important findings

1. **UR-01** - the union rep's advice never changes a wage or working-condition term; it only gates `pay_payroll`, while `pay_bonus` raises and `hire_worker` wages bypass it entirely.
2. **UR-02** - the engine's own recovery hint (`resolve_second_opinion`) cannot clear the union payroll block, and the same brief cannot be rebooked for 90 days.
3. **UR-03** - the 5,000c fee has no benefit path and a positive-probability payroll-block cost, so the engagement is strictly dominated (worst at short briefs, where a block is guaranteed).

## Method

[verification.md](verification.md) records the context, evidence classes, files read, checks performed, the delta from the prior report in this folder, and the limitations. Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.
