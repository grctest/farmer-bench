# Custom-spraying contractor (`spraying`) - entity audit

**Audit record**

- Seed reasoned about: `subq-audit-spraying-2026` (chosen for this audit; nothing was run).
- Ruleset: `realism_v1` (the sole ruleset; `resolveRunConfig` always resolves it).
- Opening scenario: `standard` canonical opening (`CANONICAL_OPENING_ID`), 40 leased acres, starting fleet including `sprayer_pull_60ft` (`src/farmbench/catalog/data/equipment.json` `starting_fleet`).
- Horizon: 365 days / 4 phases / 1,460 ticks.
- Evidence mode: source-only. **Runtime behavior was not re-probed.** No dispatcher probe was authorized, no test or check chain was run, no model provider was called. Claims are labelled `source-verified`, `committed-artifact`, `runtime-probed` (none), or `historical`.
- The prompt's "does not own a qualified rig" persona is reasoned as a counterfactual on the same opening state (the canonical opening does own a pull sprayer, condition 60); both the canonical opening and the rigless counterfactual are discussed.

**Overall verdict: Partially functional.**

- Technical support: **Partially functional**. Discovery, the seeded capacity model, the quadratic rate curve, booking persistence, Night settlement, ledger posting and ±standing are implemented and wired. The spray itself is not performed by the hired crew; `spray_field` binds a farm-owned machine and operator; the immediate hire path bypasses activation gates and consumes no pool capacity; a booking can be cancelled after the bound spray for 25% of the locked cost; the written window is settled at its start day.
- Economic: **not established, and the value proposition is inverted.** The 900¢/acre base and 2.5× ceiling are implemented, but a booked custom spray charges 900-2,250¢/acre for crew-days that never reach the field. A farm with a sprayer pays the contractor fee on top of doing the work itself; a farm without one cannot complete the booked path and forfeits 25%. The only path where contractor equipment actually sprays is the immediate product path, which the specification says must be rejected with `ENABLING_TOOL_REQUIRED`. Neither the 900¢ reference rate nor one seed establishes this service's profitability, and no run was performed.

**Finding counts**: 1 Critical, 4 High, 6 Medium, 6 Low (17 total). See [findings-and-fixes.md](findings-and-fixes.md).

**Three most important findings**

1. `CSP-01` (Critical) - a booked spraying hire supplies no machine or crew to the spray: Night settles the fee only when a farm-owned `spray_field` order completes, so the contractor never sprays and a rigless farm forfeits 25%.
2. `CSP-04` (High) - `cancel_contractor_booking` after the bound spray completed charges only 25% of the locked cost (-3 standing), a 75% discount on the service.
3. `CSP-02` (High) - immediate `hire_contractor service:spraying` with a `productId` and rate applies the spray synchronously through `applySprayWorkOrder`, bypassing `spray_field`'s certification/specialty, hygiene changeover, calibration, work-window, drift-decision and scouting/resistance gates.

**Stage documents** (the 12 numbered stages of the prompt's section 3; each carries the seven-gate classification Exposed / Reachable / Executed / Effective / Observable-recoverable / Settled-durable / Repeatable-economical)

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity, service ID and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Fully functional |
| 2 What it does versus what it records | [02-effect-vs-record.md](02-effect-vs-record.md) | Partially functional |
| 3 Seasonal capacity windows | [03-seasonal-capacity.md](03-seasonal-capacity.md) | Fully functional (Low drift) |
| 4 Booking, lead time and capacity | [04-booking-capacity.md](04-booking-capacity.md) | Partially functional |
| 5 Pricing, rate curve and reputation | [05-pricing-rate-reputation.md](05-pricing-rate-reputation.md) | Partially functional |
| 6 Quality of service and enabling-tool gates | [06-enabling-gates.md](06-enabling-gates.md) | Partially functional |
| 7 Cancellation, penalties and failure modes | [07-cancellation-failures.md](07-cancellation-failures.md) | Partially functional |
| 8 Fields, herds, machines and staff | [08-dependencies.md](08-dependencies.md) | Partially functional |
| 9 Settlement, ledger and NAV | [09-settlement-nav.md](09-settlement-nav.md) | Fully functional |
| 10 Standing and reputation | [10-standing.md](10-standing.md) | Fully functional |
| 11 Observation and next enabling tool | [11-observation.md](11-observation.md) | Partially functional |
| 12 Profit, invariants and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Not verifiable |

Method, evidence classes and limits: [verification.md](verification.md).
