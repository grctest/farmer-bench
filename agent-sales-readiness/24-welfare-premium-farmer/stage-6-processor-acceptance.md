# Stage 6 — Processor acceptance

`processorDeliveryAcceptance` does reject and reprice a low-welfare load, with a full caller chain into a booked receivable — but only through the `manage_livestock action=processor_delivery` action, which the tool's own description does not advertise. The headline `send_to_processing` tool uses only the slot scheduler and the graded premium helper, so a <50 load is accepted there. Processor pickup scheduling is also partly plausible-only: the documented `processorPickupFromSale` helper is never called and the advertised `pickupDay` is ignored.

## What works

- `processorDeliveryAcceptance(input)` (`src/farmbench/engine/livestock-processing.ts:335-380`) collects `quarantine`, `withdrawal`, `'welfare below processor floor'`, under/overweight and past-slot reasons (`:339-352`), sets `accepted = reasons.length === 0` (`:353`), and returns a `priceMultiplier` combining welfare premium/penalty with a bounded weight penalty (`:354-373`).
- Its sole production caller is `manageLivestockDepth` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:452-461`), reached from `manageLivestock` — the `manage_livestock` tool at `src/farmbench/tools/livestock/livestock.ts:12-21` — via the depth fallback at `src/farmbench/tools/livestock/registry-livestock.ts:162-174`. A rejection returns code `DELIVERY_REJECTED` with the acceptance payload (`depth.ts:462-468`).
- On acceptance, a slot is allocated by `processorDeliverySlots` (`depth.ts:476-496`), the load is priced as `baseCentsPerHead * headCount * acceptance.priceMultiplier` (`:497-500`), a `receivables`/`livestock_sales` posting is made (`:524-540`), and a `processing` scheduled item is booked with `slotDay`, `amountCents` and head count (`:541-565`). [[lat.md/tool-plumbing#Livestock sales and processing]]
- `processorDeliverySlots` itself is live in three places: `manageProcessorQueue` (`depth.ts:61-96`, exposed as `get_processor_queue` at `src/farmbench/tools/registry/markets.ts:1638-1648`), `send_to_processing` (`markets.ts:1433-1445`) and the delivery action (`depth.ts:476-488`). It orders by ready day, priority and **welfare score descending** (`src/farmbench/engine/livestock-processing.ts:261-269`), so welfare affects queue priority even where it does not change price. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- Daily capacity is real state, not a display value: usage is written to `extendedSystems.processorDeliveryUsage[year-day]` (`markets.ts:1579-1585`; `depth.ts:552-573`) and read back on subsequent calls (`markets.ts:1429-1445`; `depth.ts:469-475`).

## What is broken or missing for an AI agent

- **The enforcing branch is undiscoverable.** The `manage_livestock` description lists inspect/feed/water/collect/treat/sell/movement/... but omits `processor_delivery` (`src/farmbench/tools/livestock/livestock.ts:17`). The fallback schema exposes `action` generically (`src/farmbench/tools/input-schema-fallbacks.json`, tool `manage_livestock`), so the action is technically callable but not advertised. [[lat.md/tool-catalog#Field and animals]]
- **`send_to_processing` never calls the gate.** It checks `saleGateForHerd`, withdrawal/quarantine and slot availability (`markets.ts:1396-1460`) and then prices with `welfarePremiumMultiplier × transport` (`:1521-1526`). A sub-50 load is therefore accepted on the tool the opportunity catalog actually recommends (`src/farmbench/engine/profit-opportunities.ts:150-155`).
- **`processorPickupFromSale` is dead code.** Its doc comment says a spot sale with `channel:'processor'` must book a `kind:'processing'` receivable (`src/farmbench/engine/livestock-processing.ts:30-56`), but the only imports are `tests/unit/engine/w6-livestock-environment.test.ts:28,224`; `markets.ts:1544-1555` builds the item inline instead.
- **`pickupDay` is advertised but ignored.** The fallback schema for `send_to_processing` includes `pickupDay`/`pickup_day` (`input-schema-fallbacks.json`), yet the handler hardcodes `dueDay = state.clock.day + 14` (`markets.ts:1544`). An agent cannot schedule an earlier or later pickup through the documented argument.
- **Weight bounds default to always-pass.** `manageLivestockDepth` uses `minWeightKg = 0` and `maxWeightKg = 10_000` when the agent supplies nothing (`depth.ts:455-456`), and those keys are not in the `manage_livestock` fallback schema, so the weight-rejection half of the gate is unreachable for a normal provider caller.

## How to fix

- Add `processor_delivery` to the `manage_livestock` tool description (`livestock.ts:17`) and include `minWeightKg`, `maxWeightKg` and `dailyCapacityHead` in its fallback schema keys (`input-schema-fallbacks.json`).
- Call `processorDeliveryAcceptance` inside `send_to_processing` (`markets.ts:1432-1460`) with the derived `herdWelfare` score and `checkLivestockSaleAllowed` result, returning `DELIVERY_REJECTED` before any receivable is booked.
- Replace the duplicated inline receiver construction at `markets.ts:1544-1555` with `processorPickupFromSale(...)`, honouring an explicit `pickupDay`, and delete the duplicate curve in `livestock-processing.ts:366-371`.
- Add a fixed-seed integration test asserting that a score of 49 is rejected on `send_to_processing` but a score of 65 is accepted and repriced identically on both processing tools.

## Evidence

Source-verified: `livestock-processing.ts:30-56,261-269,335-380`; `registry-livestock-depth.ts:61-96,452-565`; `registry-livestock.ts:162-174`; `livestock.ts:12-21`; `markets.ts:1396-1460,1544-1585,1638-1648`; `profit-opportunities.ts:150-155`; `input-schema-fallbacks.json` keys for `manage_livestock`/`send_to_processing`; `tests/unit/engine/w6-livestock-environment.test.ts:28,224`. Runtime probe unavailable (folder README F-11).
