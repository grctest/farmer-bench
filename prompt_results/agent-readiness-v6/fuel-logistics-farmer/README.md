# Fuel-logistics farmer - agent-readiness audit

Persona: a fuel quartermaster whose edge is never-empty tanks at the lowest price - bulk tiers, yard reserve, delivery timing, weight uplift.

- Ruleset: `realism_v1`; horizon 365 days / 1,460 ticks; opening scenario canonical `standard` (10,000,000 cents cash, `fuel_tank` structure, opening fleet, 1,000 L summer diesel lot `L-001`).
- Seed: none fixed - no runtime probe was run. Claims are **source-verified** unless marked; runtime **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: quotes, tiers, yard capacity, deliveries, burn and reserve draws are all live, but once the opening 1,000 L lot is gone the replenishment loop is unusable: both `refuel` yard deliveries and `order_input` diesel mint lots with no persisted fuel grade, and the yard draw refuses ungraded lots (FG-1, Critical). Rationing is also bypassed by `refuel` (FG-2) and two paths write cash from a field instead of the ledger (FG-3).
- Economic viability: **not established** - no fixed-seed 365-day run. Source arithmetic: bulk tiers cap at 5% and the delivery fee is 15c/L against a 120c/L base, so delivery only pays for large orders; the persona cannot be measured without a run.

## Document index

| Document | Stage |
| --- | --- |
| `01-orientation.md` | 1 Orientation |
| `02-bulk-tiers-and-purchase.md` | 2 Bulk tiers and purchase |
| `03-yard-and-machine-reserves.md` | 3 Yard and machine reserves |
| `04-delivery.md` | 4 Delivery |
| `05-burn-accounting.md` | 5 Burn accounting |
| `06-shock-cover.md` | 6 Shock cover |
| `07-profit-and-repeatability.md` | 7 Profit and repeatability |
| `findings-and-fixes.md` | all |
| `verification.md` | all |

## Re-audit guard

- F1 (High, prior: work-order fuel burns at `DIESEL_PRICE_CENTS_PER_L * fuelMultiplier` while purchase uses `dieselQuoteCentsPerL`) - **not reproduced**: `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` computes `dieselCentsPerL = dieselQuoteCentsPerL({catalogProduct, supplyShocks, market, yearIndex, day})` (line ~2061) and passes it to `fuelConsumptionPosting`/`deliveredFuelPriceCentsPerL`. The same quote feeds `refuel` and `mix_tmr`. I do not re-report it as open.
- F2 (refuel bypasses rationing) - **confirmed**: `refuel`/`orderYardFuel` never call `rationedSupplyQuantity` or `supplyShockRationingPct`. Re-reported as FG-2.
- F3 (refuel uses a second cash authority) - **confirmed**: `scheduleFuelDelivery` and `orderYardFuel` write `cashCents: state.finance.cashCents - costCents` instead of `accountBalanceCents(ledger,'cash')`. Re-reported as FG-3.
