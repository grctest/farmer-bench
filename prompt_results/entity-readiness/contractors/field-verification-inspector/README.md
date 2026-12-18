# Field verification inspector entity audit (`verify_field` / `verify_ecosystem_credits`)

Audit context (recorded, **not runtime-probed**): seed `farmbench-audit-field-verification-inspector-01` · ruleset `standard` · opening scenario `standard` canonical opening (`buildStartingState`: 1 layer herd `H-001`, empty apiary, no dairy, no value-added lines; `src/farmbench/engine/scenario.ts#buildStartingState`) · horizon 365 days / 1,460 ticks. No dispatcher probe was run (no operator authorization); all runtime claims are **source-verified static evidence only**, never `runtime-probed`.

## Overall verdict

- **Technical support: Partially functional.** The `verify_field` tool is exposed once, reachable in M/A/E, idempotent per day, and seven of its eight check kinds compare persisted work-order effect data against `COMBINE_BOUNDS` / `SPRAYER_BOUNDS`, planter setup and skill, ration and grain-moisture readings; `verify_ecosystem_credits` refuses evidence-free claims. Two advertised outcomes are dead: the `calibration_check` kind can never flag an overdue calibration (VER-H1), and the 5,000¢ clean-audit credit is structurally unreachable because its chain-audit gate can never be satisfied (VER-C1).
- **Economic result: Not verifiable from source alone.** The 5,000¢ credit and bounded re-filing/correction costs are priced in code, but net value and a 365-day fixed-seed season were not re-probed. One seed and the scripted reference do not establish entity profitability.

Critical: 1 · High: 2 · Medium: 3 · Low: 3.

## Documents (one per prompt section-3 stage)

| # | Stage | Document | Gate result |
|---|---|---|---|
| 1 | Identity, service ID and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Pass |
| 2 | What it does vs what it only records | [02-behavior.md](02-behavior.md) | Pass |
| 3 | Best time to engage | [03-best-time.md](03-best-time.md) | Pass with findings (M1) |
| 4 | Worst time to engage / gate consequences | [04-worst-time.md](04-worst-time.md) | Pass |
| 5 | Booking, lead time and capacity | [05-booking-capacity.md](05-booking-capacity.md) | Pass with findings (H2, L3) |
| 6 | Pricing and reputation | [06-pricing-reputation.md](06-pricing-reputation.md) | Fail (C1) |
| 7 | Service quality and gates | [07-service-quality-gates.md](07-service-quality-gates.md) | Fail (H1, M3) |
| 8 | Cancellation, penalties and failure modes | [08-failure-modes.md](08-failure-modes.md) | Pass with findings (H2) |
| 9 | Interaction with fields, herds, machines, staff | [09-interactions.md](09-interactions.md) | Pass with findings (M3, L1) |
| 10 | Settlement, ledger and NAV | [10-settlement-nav.md](10-settlement-nav.md) | Fail (C1) |
| 11 | Standing and reputation | [11-standing.md](11-standing.md) | Pass |
| 12 | Profit and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Not verifiable |
| 13 | Invariants, guard paths, 365-day durability | [13-invariants-durability.md](13-invariants-durability.md) | Pass with findings (H2) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md).

Scope guardrail observed: only the inspector and the checks/settlement it directly consumes are audited; machinery calibration math, precision-agronomy math, other specialists and the farmer's home life are out of scope except where a check reads their persisted data.
