# Farm lender credit relationship entity audit (`farm_lender`)

Re-audit of one counterparty relationship: the `farm_lender` credit surface in FarmBench. Source-only audit (no tests, no check chain, no live provider, no dispatcher probe were run). Seed `3` · ruleset `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks (recorded for any future probe; no run was executed).

## Verdict

**Overall: Partially functional.**

- **Technical support: Partially functional.** The credit tools are registered once, provider-visible, reachable without hidden state, and several of them genuinely mutate terms, cash and sale eligibility. High defects remain in enforcement and durability: lien release is not bound to the secured debt, pledged grain is counted twice in the draw ceiling, one covenant has no writer, the donation outlet bypasses the lien gate, a complete filing can zero the draw ceiling, Night borrowing bypasses the persisted limit, and a rollover freeze is irreversible.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed (operator constraint), so no profitability claim is made in either direction. Source-derived arithmetic shows the package can reduce the line to zero on the canonical opening farm and a frozen line is never restored, so economic value is not established.

## Stage results

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, service ID and discovery | [01-identity-service-discovery.md](01-identity-service-discovery.md) | Partial |
| 2 | What it does versus what it records | [02-effects-vs-records.md](02-effects-vs-records.md) | Partial |
| 3 | Best time to engage | [03-best-time-window.md](03-best-time-window.md) | Partial |
| 4 | Worst time and window consequences | [04-worst-time-window-consequences.md](04-worst-time-window-consequences.md) | Partial |
| 5 | Booking, lead time and capacity | [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) | Partial |
| 6 | Pricing and reputation | [06-pricing-reputation.md](06-pricing-reputation.md) | Partial |
| 7 | Service quality and gates | [07-service-quality-gates.md](07-service-quality-gates.md) | Partial |
| 8 | Cancellation, penalties and failure modes | [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md) | Partial |
| 9 | Interaction with fields, herds, machines and staff | [09-cross-domain.md](09-cross-domain.md) | Partial |
| 10 | Settlement, ledger and NAV | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) | Pass (with LEND-12) |
| 11 | Standing and reputation | [11-standing-reputation.md](11-standing-reputation.md) | Partial |
| 12 | Profit and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Not verifiable (economics); Partial (repeatability) |
| 13 | Invariants, guard paths and 365-day durability | [13-invariants-guard-paths-durability.md](13-invariants-guard-paths-durability.md) | Partial |

## Findings

[findings-and-fixes.md](findings-and-fixes.md) - **0 Critical, 7 High, 13 Medium, 6 Low** (26 total).

High: LEND-01 lien release not bound to secured debt · LEND-02 pledged grain double-counted · LEND-03 collateral-sale covenant has no writer · LEND-04 donation bypasses lien guard · LEND-05 complete filing can zero the line · LEND-06 Night borrowing bypasses package limit · LEND-07 rollover freeze irreversible.

## Method

[verification.md](verification.md) - evidence rules, sources read, configuration, what was not run, and how prior findings were re-verified. This folder replaces the earlier pass's stage documents (`01-exposed` … `07-repeatable-economical`), which were removed.
