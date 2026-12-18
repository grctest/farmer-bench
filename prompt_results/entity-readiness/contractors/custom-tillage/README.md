# Custom tillage contractor entity audit (`till`)

Source-first audit of the single hireable service **`till` ("Custom tillage")** in FarmBench. No tests, check chain, model provider or dispatcher probe were run; every runtime claim is marked **not re-probed**.

## Fixed evidence context

| Item | Value |
|---|---|
| Seed | `farmbench-audit-till-07` (recorded for reproducibility; **no seeded draw was evaluated** because no runtime probe was authorized) |
| Ruleset | `realism_v1` (the only realism mode; `src/farmbench/engine/run-config.ts` `rulesetId`) |
| Opening scenario | `buildStartingState` default home-place farm: one leased field `F-001` (40 acres, `home_place_40`), $100,000 opening cash, starting fleet, opening phase `morning` (`initialClock`) |
| Horizon | 365 days / 4 phases per day (1,460 ticks) |
| Evidence date | 2026-12-18, working tree (which is dirty; the audit reads the checked-out source, not `HEAD`) |

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The `till` service is exposed once, reachable in M/A/E, and both the immediate and booked paths execute a real `applyFieldOperationCompletion` till that changes residue, compaction, soil organic matter, weed seedbank, phosphorus stratification and tillage stamps. The no-till and trafficability refusals are real. However the immediate path never draws down the seeded crew-day pool, the contractor till never writes the seedbed seam, and the work-window weather gate is not applied.
- **Economic result: Not verifiable.** No fixed-seed 365-day run was authorized. Source arithmetic bounds one 40-acre pass at 103,200–250,000 cents depending on week/standing, while the only NAV channel it touches (soil-quality compaction) prices at a few thousand cents; the seedbed establishment channel is not written at all. Neither the 2,500¢ reference rate nor one seed establishes profitability.

## Documents

| Section-3 stage | Document | Verdict |
|---|---|---|
| 1 Identity, service ID and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Pass |
| 2 What it does vs what it records | [02-effect-vs-record.md](02-effect-vs-record.md) | Partial |
| 3 Seasonal capacity windows | [03-seasonal-capacity.md](03-seasonal-capacity.md) | Partial |
| 4 Booking, lead time and capacity | [04-booking-lead-time.md](04-booking-lead-time.md) | Partial |
| 5 Pricing, rate curves and reputation | [05-pricing-reputation.md](05-pricing-reputation.md) | Partial |
| 6 Quality and enabling-tool gates | [06-quality-enabling-gates.md](06-quality-enabling-gates.md) | Partial |
| 7 Cancellation, penalties and failure modes | [07-cancellation-failure-modes.md](07-cancellation-failure-modes.md) | Partial |
| 8 Interaction with fields, herds, machines and staff | [08-field-herd-machine-staff.md](08-field-herd-machine-staff.md) | Partial |
| 9 Settlement and ledger/NAV | [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md) | Partial |
| 10 Standing and reputation consequences | [10-standing-reputation.md](10-standing-reputation.md) | Partial |
| 11 Observation and the next enabling tool | [11-observation-next-tool.md](11-observation-next-tool.md) | Partial |
| 12 Profit, invariants and repeatability | [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) | Not verifiable |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 7 |
| Low | 12 |

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method and limits: [verification.md](verification.md).

## Evidence classes

- **source-verified** — read directly from the current working-tree source in this audit.
- **committed-artifact** — a committed test/document artifact; dated evidence, not proof of today's runtime.
- **runtime-probed** — none in this audit (no operator authorization).
- **historical** — prior reports, CHANGELOG or implementation notes.
