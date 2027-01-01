# Prompt: The custom grain-hauling contractor (FarmBench individual-entity audit)

Audit of the `hauling` custom-hire service against `prompts/plan-prompt/contractors-03-custom-hauling.md`. Re-derived from current source on 2026-12-28, with one fixed-seed public-dispatcher probe.

## Overall verdict

**Fully functional (technical support); economic viability not established**

*Post-implementation verdict (originally audited as "Partially functional"; the audit evidence below is preserved).* All eleven findings (F-01 to F-11) are now implemented and verified: booking capacity applies the same NPC-arena share, standing and own-booking context as every read tool; the displayed quote and the charged rate come from one shared pricing basis; `get_shared_market`, `get_machinery_status` and `get_contractor_market` agree on hauling capacity and price; the observation booking row uses the same capacity context; the booking window enforces its `endDay` bound and scans nine weeks ahead over the published eight-week quote surface; hauling/trucking bookings raise an action-naming alert; immediate recorded-only hauling needs no grain lot and moves nothing; late-year quote scans normalize the absolute week; and the contractor-booking invariant validates its spec window and effect kind. Economic viability remains not established by one fixed seed (as the original audit recorded).

The original audit found the core loop reachable and the recorded-only contract honest, with material capacity/quote-consistency and alerting defects. Those defects are resolved; see the "Implementation status" sections in `findings-and-fixes.md` and `verification.md`.

**Original audit verdict (pre-fix, preserved):** Partially functional

The custom-hauling loop exists and is reachable: the agent can discover 8-week hauling quotes, book a real field into a capacity-checked week, pay a 25% cancellation penalty, settle the locked cost and +2 standing at Night, and the hire is persisted as `recorded_only` with no grain movement. A fixed-seed public-dispatcher probe confirmed those core paths.

However, the capacity and quote presentation is not internally consistent. In `npc_arena` runs the booking gate ignores the NPC share that every read tool applies; the market quote is computed from standing/bookings-adjusted remaining capacity while the charge is computed from raw seeded remaining capacity; `get_shared_market` publishes a different hauling capacity and price from `get_contractor_market`; an in-window `startDay` with a long `endDay` escapes the 8-week horizon; and no hauling-specific observation alert names the recorded-only next action. Those are material advertised-capability and economic-clarity defects, not core-loop blockers.

- **Technical support:** functional with material defects. Core recorded-only booking, cancellation, Night settlement and standing mechanics are implemented and the principal path was runtime-probed; capacity/quote consistency and hauling alerting need fixes.
- **Economic viability:** not established. The probe covered a single fixed-seed booking/cancel/honour cycle; it did not run a 365-day season, and neither the 700¢/acre reference rate nor one seed proves profitability.

## Evidence and scenario

- Evidence classes used: `source-verified` (current tree), `runtime-probed` (fixed-seed public dispatcher), `committed-artifact` (existing tests, not executed here), `historical` (prompt implementation notes).
- Runtime probe: `probes/probe-hauling.ts`, output `probes/probe-hauling-output.json`.
- Fixed seed: `contractors-custom-hauling-probe-2026-12-28`.
- Ruleset / scenario: standard ruleset, shipped catalog via `loadCatalogBundle()`, `createRun` starting farm (including the default NPC competitor arena), Morning day 1; additional scenario states were day 218 (week 31, peak) and day 5 Night.
- Horizon: single-cycle and edge-case probes, not a 365-day terminal season. No `bun test`, full check chain, live model provider or source modifications were used.

## Stage verdicts

| # | Stage | Verdict |
|---|---|---|
| 1 | Identity, service ID and discovery | Partially functional |
| 2 | Recorded-only versus real effect | Fully functional |
| 3 | Seasonal capacity windows | Partially functional |
| 4 | Booking, lead time and capacity | Partially functional |
| 5 | Pricing, rate curves and reputation | Partially functional |
| 6 | Service quality and enabling gates | Fully functional |
| 7 | Cancellation, penalties and failure modes | Fully functional |
| 8 | Fields, herds, machines and staff | Fully functional |
| 9 | Settlement, ledger and NAV | Fully functional |
| 10 | Standing and reputation consequences | Fully functional |
| 11 | Observation and next enabling tool | Partially functional |
| 12 | Profit, invariants and repeatability | Partially functional (technical); economic not established |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-discovery.md](01-identity-discovery.md)
- [02-recorded-vs-effects.md](02-recorded-vs-effects.md)
- [03-seasonal-capacity.md](03-seasonal-capacity.md)
- [04-booking-lead-time.md](04-booking-lead-time.md)
- [05-pricing-rate-reputation.md](05-pricing-rate-reputation.md)
- [06-quality-enabling-gates.md](06-quality-enabling-gates.md)
- [07-cancellation-failures.md](07-cancellation-failures.md)
- [08-fields-herds-machines-staff.md](08-fields-herds-machines-staff.md)
- [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md)
- [10-standing-reputation.md](10-standing-reputation.md)
- [11-observation-next-tool.md](11-observation-next-tool.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

