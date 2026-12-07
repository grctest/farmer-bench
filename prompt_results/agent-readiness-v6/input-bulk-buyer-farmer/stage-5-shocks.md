# Stage 5 — Shocks

Trace price shocks, strikes, rationing, revised ETAs, and inventory bridging
without duplicate deliveries or caller-forged availability.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Shock notices and order readouts |
| Reachable | Pass (source) | Supply-shock system always assembled (`systems.ts:95-112`) |
| Executed | Pass (source) | `advanceSupplyShocks` (`supply-shocks.ts:278`) |
| Effective | Pass (source) | Rationing + price multiplier in `placeInputOrder` (`input-market.ts:727-758`) |
| Observable/recoverable | Pass (source) | `SUPPLY_SHOCK_*`, `INPUT_ETA_REVISED`, `FUEL_RATIONED` |
| Settled/durable | Pass (source) | Rationed orders refunded (`supply-shocks.ts:473-490`) |
| Repeatable/economical | Not re-probed | Bridging value not measured |

## Trace

- **Handler.** Strike draw (`input-market.ts:706`), active-shock rationing
  (727-739), shock price multiplier (751), seeded price shock (779-795).
- **Engine mutation.** `advanceSupplyShocks` rolls/expires; `revalidateSupplyShockExposure`
  reduces scheduled deliveries and refunds prepaid (`supply-shocks.ts:391`).
- **Scheduler/Night caller.** `createSupplyShockSystem` in the standard set.
- **Persisted state/invariants.** `state.supplyShocks.records`.
- **Observation/alert.** `activeRationingShock` names the shock in the ETA notice
  (`supply-shocks.ts:160`; `inputs.ts:444`).
- **Ledger/NAV.** Refund cash debit / prepaid credit (`supply-shocks.ts:475`).
- **Source symbols.** `createSupplyShockSystem`, `supplyShockPriceMultiplier`,
  `rationedSupplyQuantity`, `activeRationingShock`.
- **Evidence class.** source-verified.

## Notes

Inventory bridging is real: the agent holds stock bought before a shock and the
shock only affects new quotes/orders and pending deliveries. Caller-supplied
supplier stock is ignored (`input-market.ts:681-682`), so availability cannot be
forged. Duplicate deliveries are prevented by unique scheduled ids and the
duplicate-lot guard at delivery (`input-market.ts:1071`). Stage verdict:
**implemented, runtime not re-probed.**
