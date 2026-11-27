# Stage 5: Shocks — input-bulk-buyer-farmer

## Stage verdict

Not functional in the standard ruleset (source-verified).

## Scope

Price shocks, strikes, rationing, revised ETAs and inventory bridging without duplicate deliveries or caller-forged availability.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| System creation | `catalogSystemOptions` creates `supplyShocks` only for `realism_v1` | source-verified |
| Standard systems | `createStandardSystems` pushes the system only when the option exists | source-verified |
| Shock mechanics | `supplyShockPriceMultiplier`, `rationedSupplyQuantity`, `activeRationingShock` are real where enabled | source-verified |
| Quote reach | `placeInputOrder` consults the multiplier only when the seam exists | source-verified |
| Signal quality | `adviceObservation` publishes advice/rumours but does not create shocks | source-verified |
| Delivery | scheduled orders still deliver once on their due tick | source-verified |
| Ledger / NAV | No shock-specific settlement | source-verified |

## Positive path (realism_v1 only)

A fuel/fertilizer shock raises the quote and rations fills; an agent with yard stock bridges the shock without duplicate deliveries.

## Negative / guard path

In `standard`, there is nothing to time: the persona's buy-low strategy has no shock exposure (**IB-01**). Advice signals alone cannot move quotes.

## Exact source citations

- src/farmbench/engine/systems.ts#catalogSystemOptions#createStandardSystems
- src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity#activeRationingShock
- src/farmbench/engine/info-network.ts#adviceObservation

## Evidence labels

**source-verified** for all rows; prior IB-01 lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **IB-01 (High):** no standard-ruleset shocks.
