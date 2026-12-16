# Fuel reserve gating - agent-readiness audit

Lens: fuel burn, tank reserve and delivery costs gate field work and post to the
ledger rather than being display-only.
Persona: an AI agent on a fixed-seed (`--seed 1`) season quotes and orders fuel,
drains tanks through work orders and `end_phase`, and inspects machinery,
inventory and the ledger.

**Verdict: READY-WITH-GAPS.** Burn really draws the tank against a 5 L reserve,
dispatch refuses `FUEL_EMPTY` with `refuel` as the enabling tool, and fuel cost
posts from litres times the delivered price. But the same litres are expensed
twice across the refuel and burn seams, and the burn always credits
`inventory` even when the fuel was bought at the pump.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Tank, reserve and fuel stock readable. |
| 2 | Quote and delivery | [02-quote-and-delivery.md](02-quote-and-delivery.md) | Delivery cost priced and scheduled. |
| 3 | Burn | [03-burn.md](03-burn.md) | Tank draw in the machinery tick. |
| 4 | Reserve floor | [04-reserve-floor.md](04-reserve-floor.md) | 5 L consumed by gate and burn. |
| 5 | Work gating | [05-work-gating.md](05-work-gating.md) | Dry tank refuses with `FUEL_EMPTY`. |
| 6 | Cost posting | [06-cost-posting.md](06-cost-posting.md) | Litres x delivered price; double expense. |
| 7 | Economy | [07-economy.md](07-economy.md) | Bulk tiers are real but thin. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Fuel-logistics probes exist; no tank-to-ledger probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
