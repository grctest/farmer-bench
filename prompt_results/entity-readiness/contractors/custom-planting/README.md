# Custom planting contractor entity audit (`plant`)

## Basis

| Knob | Value | Why |
|---|---|---|
| Seed | `farmbench` | Engine fallback seed in the contractor/hire/observe paths (`context?.seed ?? 'farmbench'`); the opening seed is `OPENING_SEED`. No seeded draw was executed for this audit. |
| Ruleset | `realism_v1` | The only shipped ruleset (`resolveRunConfig` always resolves it). |
| Opening scenario | Canonical `standard` opening (`buildStartingState`) | 40-acre starting lease, opening fleet including `planter_8row`, two opening zones per field. The "does not own a planter" persona is the same opening after a live `sell_machine` of `planter_8row` (reachable state, not run). |
| Horizon | 365 days / 1,460 ticks / 4 phases per day | Frozen crop-year calendar. |

**Evidence discipline.** This is a source-only audit. No test, check chain, live model provider or dispatcher probe was run. Runtime behaviour is **not re-probed**. Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed** (none here) or **historical** (prior reports only, never used for current status).

## Verdict

**Partially functional** for `plant` custom planting.

- **Technical support:** the discovery, seeded pool, Gaussian demand, rate curve, booking persistence, cancellation forfeiture, standing moves, Night settlement and observation are real source-backed mechanics. But the enabling `plant_field` still requires an owned, capable planter and an operator: the contractor booking is never a resource for the plant order. A farm without a planter cannot realise the service, and a farm with one pays the contractor fee *on top of* its own planter/crew doing the work.
- **Economic:** not viable as a production substitute. The hire changes no production variable; it is a certain fee (3,200-8,000 c/acre) plus a locked-capacity reservation, with only a +2 counterparty standing benefit. That is a source-derived dominance result, not a seed-profitability claim. No fixed-seed 365-day run was executed, so no runtime economic result is claimed.

## Documents

| # | Stage | Document | Gate |
|---|---|---|---|
| 1 | Identity, service ID and discovery | [01-identity-service-discovery.md](01-identity-service-discovery.md) | Pass |
| 2 | What it does vs what it records | [02-what-it-does-vs-records.md](02-what-it-does-vs-records.md) | **Fail** |
| 3 | Seasonal capacity windows | [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md) | Partial |
| 4 | Booking, lead time, capacity | [04-booking-lead-time-capacity.md](04-booking-lead-time-capacity.md) | Partial |
| 5 | Pricing, rate curve, reputation | [05-pricing-rate-curve-reputation.md](05-pricing-rate-curve-reputation.md) | Pass (with caveats) |
| 6 | Quality of service and enabling gates | [06-enabling-tool-gates.md](06-enabling-tool-gates.md) | Partial |
| 7 | Cancellation, penalties, failure modes | [07-cancellation-penalties-failure-modes.md](07-cancellation-penalties-failure-modes.md) | Partial |
| 8 | Fields, herds, machines, staff | [08-field-herd-machine-staff.md](08-field-herd-machine-staff.md) | **Fail** |
| 9 | Settlement and ledger/NAV | [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md) | Pass (with caveats) |
| 10 | Standing and reputation | [10-standing-reputation.md](10-standing-reputation.md) | Pass |
| 11 | Observation and next enabling tool | [11-observation-next-enabling-tool.md](11-observation-next-enabling-tool.md) | Partial |
| 12 | Profit, invariants, repeatability | [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) | Not verifiable (source-only) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) (2 Critical, 3 High, 7 Medium, 8 Low). Method and evidence classes: [verification.md](verification.md).

## Scope

In scope: the `plant` service of `hire_contractor`, its pool/rate/booking/cancel/settle/standing path, the enabling `plant_field` path, and only the seed, field, soil-temperature, machine, operator, ledger and NAV systems it directly depends on. `drill`, `till`, `tiling`, `combine_harvest` and the recorded-only services share the model but are out of scope except where they prove a shared defect.
