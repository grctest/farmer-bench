# `tiling` custom hire (tile drainage installer) (FarmBench individual-entity audit) — current-source entity audit

**Overall verdict: Partially functional.** **Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

- **Technical support:** Exposed, capacity-checked, priced from state and settled once with live reputation; 5 material gap(s) remain.
- **Economic result:** Not verifiable without runtime: 12000¢/acre (catalog base; dead in handler) reference base and 30000¢/acre (dead in handler) ceiling are source-derived; no fixed-seed season was run and no entity profitability is claimed.

## Stage index

- [Stage 1 — Identity, service ID and discovery](stage-1.md)
- [Stage 2 — Real effect versus recorded-only](stage-2.md)
- [Stage 3 — Seasonal capacity windows](stage-3.md)
- [Stage 4 — Booking, lead time and capacity](stage-4.md)
- [Stage 5 — Pricing, rate curves and reputation](stage-5.md)
- [Stage 6 — Quality of service and enabling-tool gates](stage-6.md)
- [Stage 7 — Cancellation, penalties and failure modes](stage-7.md)
- [Stage 8 — Interaction with fields, herds, machines and staff](stage-8.md)
- [Stage 9 — Settlement and ledger/NAV](stage-9.md)
- [Stage 10 — Standing and reputation consequences](stage-10.md)
- [Stage 11 — Observation and the next enabling tool](stage-11.md)
- [Stage 12 — Profit, invariants and repeatability](stage-12.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Current finding count: 9

- **High** `TD-01` — advertised rate curve is dead; tiling is charged a flat 95000¢/acre
- **Medium** `TD-02` — drainage is installed by `contractorTileInstallEffect`, not `applyFieldOperationCompletion`
- **Medium** `TD-03` — trafficability and no-till gates do not cover `tiling`
- **Low** `TD-04` — settlement debits `structures`, not `contractor_expense`
- **Low** `TD-Q9` — published quote surface is nine weeks, not the documented eight
- **Medium** `TD-BELOW` — below-quote offered rate is rejected only on future bookings
- **Low** `TD-ROUND` — per-acre quote rounds to whole cents, not the documented `ceil(rateCents/10)`
- **Low** `TD-PENALTY` — `ContractorBooking.cancellationPenaltyCents` is per crew-day and has no live reader
- **Medium** `TD-OBSSEED` — compact-observation booking capacity uses hardcoded seed `farmbench`

## Now-fixed items (mark resolved, do not carry forward)

Compact-observation contractor booking slice and 8-week quotes are now implemented (`observe-views.ts:3180-3408`, `observe.ts:2078-2146`) — the stale 'no compact observation' findings are resolved. Also resolved: Night +2/−3 and expiry forfeiture (`coop-system.ts:501-559,1171-1198`), integer-acre check (`machinery.ts:2165-2178`), adjusted market quotes (`machinery.ts:543-593`), zero owned-machine wear/fuel for hires (`machinery.ts:3000-3002,3086-3088`), due-year-aware capacity (`machinery.ts:495-522`).

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.
