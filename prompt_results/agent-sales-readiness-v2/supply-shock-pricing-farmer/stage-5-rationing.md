# Stage 5 — Rationing

Rationing must constrain real order availability, including fuel deliveries, and notices must be truthful.

## What works

- `[src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity]` (`supply-shocks.ts:180-213`) returns `availableQuantity`/`shortfallQuantity` with substitute recovery, and is called by `placeInputOrder` (`input-market.ts:616-621`) and the shock revalidation pass (`supply-shocks.ts:431-436`).
- v1's fuel gap is fixed: the revalidation loop now includes `kind === 'fuel_delivery'` (`supply-shocks.ts:403-416`), maps it to the `fuel` category, and issues balanced cash/prepaid refunds for rationed quantities (`:441-465`).
- v1's false-ETA-notice gap is fixed: `inputs.ts` guards on `rationingPct < 100` (`tools/registry/inputs.ts:306-318`) and names only a real shock via `activeRationingShock` (`supply-shocks.ts:147-162`).

## What is broken or missing for an AI agent

- Rationing only executes when a shock exists in state, which never happens in the default ruleset (Stage 2), so a `standard --seed 1` run cannot show a rationed fuel/fertilizer order.
- `supplyShockSubstitutes` returns published names but they are not mapped to a purchasable SKU in the revalidation path, so a rationed order has no executable reroute.

## How to fix

- Enable shock rolling in the scored ruleset (Stage 2) and map substitutes to purchasable products with an `enablingTool:'order_input'` reroute; add a seeded test asserting a rationed fuel delivery with a balanced refund.

## Evidence

- `supply-shocks.ts:147-162,180-213,403-465`; `input-market.ts:616-621`; `tools/registry/inputs.ts:306-318`.
- Probe unrun (EIO); rationing logic verified by source and committed unit tests.
