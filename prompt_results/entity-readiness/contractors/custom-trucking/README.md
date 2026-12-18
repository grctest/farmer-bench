# Custom trucking contractor entity audit (`trucking`)

**Overall verdict: Partially functional.**

- **Technical support: Partially functional.** The `trucking` hire is registered once, provider-visible, phase-gated, capacity-checked, settled through the Night composer, disclosed in observation, and honestly recorded-only (no hidden grain or field effect). The booking-capacity accounting and the multi-year booking identity are not durable: three readers disagree on booked crew-days, an immediate hire never persists its drawdown, trusted standing overstates bookable weeks, and reused booking ids can permanently wedge settlement or duplicate notice ids.
- **Economic result: Not economically viable as a trucking service.** A hire charges `ratePerAcre × field acres` (900c/acre base, up to 2,250c/acre at full booking) and delivers no grain movement, no truck, no operator and no freight relief. Its only return is +2 contractor standing (or −3 and a 25% forfeiture on cancellation). The real delivery is the separate `schedule_delivery → haul_load → settle_elevator` path, which charges its own freight. Neither the 900c reference rate nor one seed establishes profitability, and no fixed-seed NAV run was executed here.

**Audit record (fixed for this document):** seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` (the sole ruleset) · opening scenario `standard` (`CANONICAL_OPENING_ID`) · difficulty `standard` · observability `full` · horizon **365 days / 1,460 ticks** (one crop year), with the year-boundary durability question reasoned about separately. Runtime behavior was **not re-probed**: no `bun test`, no check chain, no live model provider and no dispatcher probe were run (no operator authorization). All claims below are **source-verified** or **committed-artifact**; none is runtime-probed.

## Documents

| # | Section-3 stage | Document | Stage result |
|---|---|---|---|
| 1 | Identity, service ID, discovery | [01-identity-discovery.md](01-identity-discovery.md) | Pass with Low findings |
| 2 | What it does versus records | [02-recorded-vs-actual.md](02-recorded-vs-actual.md) | Pass (recorded-only, honest) with Low finding |
| 3 | Seasonal capacity windows | [03-seasonal-capacity.md](03-seasonal-capacity.md) | Partial (hint and rate reads) |
| 4 | Booking, lead time, capacity | [04-booking-capacity.md](04-booking-capacity.md) | Partial (drawdown accounting) |
| 5 | Pricing, rate curve, reputation | [05-pricing-reputation.md](05-pricing-reputation.md) | Partial (standing leaks into rate) |
| 6 | Service quality and enabling gates | [06-quality-enabling-gates.md](06-quality-enabling-gates.md) | Pass |
| 7 | Cancellation, penalties, failure modes | [07-cancellation-failures.md](07-cancellation-failures.md) | Partial (id reuse, cancel gate) |
| 8 | Fields, herds, machines, staff | [08-interactions.md](08-interactions.md) | Partial (no crew substitution) |
| 9 | Settlement, ledger, NAV | [09-settlement-nav.md](09-settlement-nav.md) | Partial (multi-year id reuse) |
| 10 | Standing and reputation | [10-standing-reputation.md](10-standing-reputation.md) | Pass with Medium finding |
| 11 | Observation and next enabling tool | [11-observation-next-tool.md](11-observation-next-tool.md) | Partial (type and booked-share drift) |
| 12 | Profit, invariants, repeatability | [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) | Not verifiable numerically; structural Partial |

Supporting documents: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 7 |
| Low | 11 |

No Critical finding is claimed inside the recorded 365-day horizon: the two High findings are durable-state and harness-fault defects that bite on the second year or after a cancel/rebook sequence, and no money-minting path was found.

## Three most important findings

1. **TRK-H1** — Booking ids are not year-scoped (`CONTRACTOR-<service>-<startDay>-<seq>`), and `settleDueContractorBookings` skips any booking whose `NOTICE-CONTRACTOR-BOOKING-<id>` already exists; a later-year rebooking is never settled or forfeited and its locked cost stays counted against NAV forever.
2. **TRK-H2** — Forfeiture/expiry notices use literal ids keyed on the booking id, so id reuse produces duplicate notice ids; the dispatcher then rejects the next cancel as `INVARIANT_VIOLATION`, and a Night forfeiture can throw through `runTick` as a harness fault.
3. **TRK-M1** — Three readers disagree about booked crew-days: the booking gate prorates a booking across its written window, while `get_shared_market` and `buildObservation` count the whole quantity in one week (derived from `weekIndex` in one place and `dueDay` in another), so the share the agent sees is not the share the gate enforces.
