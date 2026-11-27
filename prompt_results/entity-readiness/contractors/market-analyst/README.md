# market analyst — individual-entity readiness audit

Audit target: the single `market_analyst` information provider (kind `analyst`, accuracy 0.60, bias 0.10, 50,000¢ fee, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false`) and the market-report, basis/HTA/options and buyer-reputation surface attributed to it. Everything else is out of scope except prices, standing bands and the fee.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |

The analyst is exposed once, reachable in every phase, charges a fixed 50,000¢ through a balanced ledger posting, and its 0.60/0.10 draw demonstrably shapes a seeded, lag-delivered signal. A fresh `price` signal can move a `sell_spot` quote inside a 100 bps engine-owned cap. However, basis/HTA/options/supply-shock/reputation signals have no settlement consumer and are advisory-only; the published fee is waivable by a `market_news` subscription; and no A/B fixed-seed run establishes that the fee is recouped.

## Evidence policy and persona record

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1. Identity, service ID and discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Fully functional |
| 2. What it actually does versus what it only records | [stage-02-does-vs-records.md](stage-02-does-vs-records.md) | Partially functional |
| 3. Best time to engage | [stage-03-best-time.md](stage-03-best-time.md) | Partially functional |
| 4. Worst time / lag consequences | [stage-04-worst-time-lag.md](stage-04-worst-time-lag.md) | Partially functional |
| 5. Booking, lead time and capacity | [stage-05-booking-capacity.md](stage-05-booking-capacity.md) | Fully functional |
| 6. Pricing and reputation | [stage-06-pricing-reputation.md](stage-06-pricing-reputation.md) | Partially functional |
| 7. Service quality and gates | [stage-07-quality-gates.md](stage-07-quality-gates.md) | Partially functional |
| 8. Cancellation, penalties and failure modes | [stage-08-cancellation-failures.md](stage-08-cancellation-failures.md) | Fully functional |
| 9. Interaction with fields, herds, machines and staff | [stage-09-interactions.md](stage-09-interactions.md) | Fully functional |
| 10. Settlement, ledger and NAV | [stage-10-settlement-nav.md](stage-10-settlement-nav.md) | Fully functional |
| 11. Standing and reputation | [stage-11-standing-reputation.md](stage-11-standing-reputation.md) | Fully functional |
| 12. Profit and repeatability | [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Not verifiable |
| 13. Invariants, guard paths and 365-day durability | [stage-13-invariants-durability.md](stage-13-invariants-durability.md) | Partially functional |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — gate coverage, symbols opened, and what was not verified.

## Finding counts

Critical 0 · High 1 · Medium 3 · Low 1 (5 total).

## Scope guardrails observed

No audit of every marketing channel, every advice source, other specialists, farm operations or household/succession. No source, test, catalog, config, `lat.md/` or sibling output folder was modified.
