# Tile drainage installation contractor entity audit (`tiling`)

Narrow-entity audit of the `tiling` custom-hire service ("Tile drainage installation") in FarmBench. Read-only, source-first: no source, test, catalog, configuration or `lat.md/` file was modified, no test or check chain was run, and no live model provider was called.

## Recorded audit parameters

| Parameter | Value |
|---|---|
| Seed | `tile-audit-2026` (declared for reasoning; **no engine execution was performed**, so no draw was actually consumed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`), difficulty `standard`, observability `full` |
| Opening scenario | `standard` / `buildStartingState`: one field `F-001` (40 ac, soil class B), 10,000,000¢ cash, no tile drainage |
| Horizon | 365 days / 1,460 ticks |
| Runtime | **Not re-probed.** No dispatcher probe was authorized, so every runtime-success claim is marked not re-probed. |

Evidence classes used: **source-verified** (current working-tree source read), **committed-artifact** (tests/docs in the tree), **runtime-probed** (none in this audit), **historical** (prior reports only, never used to establish current status).

## Verdict

- **Technical support: Partially functional.** The service is exposed once and reachable, the hire installs a real, persisted tile system that the agronomy tick consumes, bookings settle at Night, cancellation charges 25 % and moves standing, and the state survives ticks and the year boundary. Material defects remain: a booked tiling can charge the full locked cost with no drainage effect (and still awards +2 standing), the tiling price authority is split three ways (95,000¢/acre vs a 12,000–30,000¢/acre curve), immediate hires never draw the crew pool down, capacity hints can exceed the physical pool, the nightly blowout roll is applied to a per-season probability, and the durable tile asset is not counted in NAV.
- **Economic: Not viable inside one 365-day season at reference rates as currently scored.** On the opening 40-acre field a tiling job costs 480,000–1,200,000¢ (12,000–30,000¢/acre) plus a 10,000¢/yr maintenance charge, while the drainage asset is not scored in NAV and the expected blowout-repair bill (304,000¢ per blowout, rolled nightly) can exceed the installation cost. It only pays if it prevents a drown-out or a major waterlogging loss in the same season. One seed or the 12,000¢ reference rate does not establish profitability.

## Documents

| §3 stage | Document | Result |
|---|---|---|
| 1 Identity and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Pass with drift (quote authority) |
| 2 Real effect vs recorded | [02-real-effect.md](02-real-effect.md) | Pass (real effect), mechanism drift |
| 3 Seasonal capacity windows | [03-seasonal-capacity.md](03-seasonal-capacity.md) | Pass with calibration tension |
| 4 Booking, lead time, capacity | [04-booking-capacity.md](04-booking-capacity.md) | Partial (no drawdown; 8-week horizon) |
| 5 Pricing, rate curve, reputation | [05-pricing-reputation.md](05-pricing-reputation.md) | Partial (split price authority) |
| 6 Quality and enabling gates | [06-quality-enabling-gates.md](06-quality-enabling-gates.md) | Pass with gaps |
| 7 Cancellation and failure modes | [07-cancellation-failures.md](07-cancellation-failures.md) | Partial (settlement failure mode) |
| 8 Fields, herds, machines, staff | [08-fields-machines-staff.md](08-fields-machines-staff.md) | Pass with drift |
| 9 Settlement, ledger, NAV | [09-settlement-nav.md](09-settlement-nav.md) | Partial (tile not in NAV) |
| 10 Standing and reputation | [10-standing-reputation.md](10-standing-reputation.md) | Pass with drift |
| 11 Observation and next tool | [11-observation-next-tool.md](11-observation-next-tool.md) | Partial (hint drift) |
| 12 Profit, invariants, repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Not verifiable at runtime; source analysis only |

Findings (15: 2 High, 4 Medium, 9 Low): [findings-and-fixes.md](findings-and-fixes.md).
Method, limits and evidence log: [verification.md](verification.md).
