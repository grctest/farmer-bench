# paid weather service

Individual-entity agentic-readiness audit, re-run against current `src/` and `lat.md/`.

| Field | Value |
|---|---|
| Overall verdict | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |
| Evidence | source-verified; runtime not re-probed |
| Prompt | `prompts/plan-prompt/` (see persona record in each stage) |

## Stage documents

- [Stage 1 — Identity, service ID and discovery](stage-01-identity-discovery.md)
- [Stage 2 — What it actually does versus what it only records](stage-02-does-vs-records.md)
- [Stage 3 — Best time to engage](stage-03-best-time.md)
- [Stage 4 — Worst time to engage and freshness consequences](stage-04-worst-time-lag.md)
- [Stage 5 — Booking, lead time and capacity](stage-05-booking-capacity.md)
- [Stage 6 — Pricing and reputation](stage-06-pricing-reputation.md)
- [Stage 7 — Service quality and gates](stage-07-quality-gates.md)
- [Stage 8 — Cancellation, penalties and failure modes](stage-08-cancellation-failures.md)
- [Stage 9 — Interaction with fields, herds, machines and staff](stage-09-interactions.md)
- [Stage 10 — Settlement, ledger and NAV](stage-10-settlement-nav.md)
- [Stage 11 — Standing and reputation](stage-11-standing-reputation.md)
- [Stage 12 — Profit and repeatability](stage-12-profit-repeatability.md)
- [Stage 13 — Invariants, guard paths and 365-day durability](stage-13-invariants-durability.md)

## Consolidated results

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions, now-fixed items
- [verification.md](verification.md) — seven gates, symbols opened, evidence-class ledger, what was not verified

## Top findings

- PW-01 (High): paid forecast never gates a work window or work order.
- PW-02/03 (Medium): no delivered weather signal; two fee instruments share one published number.
- PW-04 (Low): fidelity chain tightens confidence, not physical risk.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
