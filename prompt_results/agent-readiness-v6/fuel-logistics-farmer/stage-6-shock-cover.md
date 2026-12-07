# Stage 6 — Shock cover

Persona question: do fuel price multipliers and rationed supply flow through quotes, orders, deliveries and observations, so inventory bridges a shock and rejected orders do not consume cash without fuel?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `get_supply_shocks` (`advanced-systems.ts:301`) |
| Reachable | Pass | active shocks on state |
| Executed | Pass for quote/order | `supplyShockPriceMultiplier` used by `dieselQuoteCentsPerL` (`machinery.ts:1341`) and `placeInputOrder` |
| Effective | Partial (F-82-1) | rationing enforced on `order_input`, not on `refuel` |
| Observable/recoverable | Pass | shock warnings; rejected orders post nothing |
| Settled/durable | Partial | inventory bridges; refuel rationing gap |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `get_supply_shocks`, `refuel`, `order_input`.
- **Registration/availability:** one entry each.
- **Handler/engine:** `supplyShockPriceMultiplier` (`supply-shocks.ts:112`) and `rationedSupplyQuantity` (`:201`).
- **Live fuel callers:** `dieselQuoteCentsPerL` calls the multiplier (`machinery.ts:1341-1345`); `placeInputOrder` calls rationing (`input-market.ts:734`); `market-input-quote` calls it (`:152`). **No `refuel` path calls rationing** (`grep rationedSupplyQuantity`).
- **Scheduler/Night caller:** delivery/stock conversion (stage 4).
- **Persisted state/invariants:** shock records with year/day window; inventory lots.
- **Observation/alert:** shock status; fuel lot quality gate (`fuelLotExitGate`).
- **Ledger/NAV:** rejected/partial orders must not debit cash; `placeInputOrder` posts only delivered quantity, `refuel` is uncapped.
- **Source symbols:** `supplyShockPriceMultiplier`, `rationedSupplyQuantity`, `dieselQuoteCentsPerL`, `placeInputOrder`, `refuel`.
- **Evidence class:** source-verified.

## Notes

F-82-1 is the shock-cover defect: price moves through both paths, but quantity rationing only through the input-order path.
